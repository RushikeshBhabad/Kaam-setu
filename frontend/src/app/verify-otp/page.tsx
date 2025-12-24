'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Loader2, ArrowLeft } from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();
  
  const phone = searchParams.get('phone') || '';
  const email = searchParams.get('email') || '';
  const purpose = searchParams.get('purpose') || 'register';
  
  // Use email if provided, otherwise fall back to phone
  const identifier = email || phone;
  const verificationType = email ? 'email' : 'phone';
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!identifier) {
      router.push('/login');
    }
  }, [identifier, router]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    pastedData.split('').forEach((char, index) => {
      newOtp[index] = char;
    });
    setOtp(newOtp);
    
    const focusIndex = Math.min(pastedData.length, 5);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    
    try {
      // Use 'login' purpose to match what backend expects
      await authApi.resendOTP({ 
        phone: verificationType === 'phone' ? identifier : undefined, 
        email: verificationType === 'email' ? identifier : undefined,
        purpose: purpose === 'login' ? 'login' : 'verification' 
      });
      toast.success(`OTP sent successfully! Check your ${verificationType === 'email' ? 'email' : 'console'}.`);
      setResendTimer(60);
      setCanResend(false);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to resend OTP');
    }
  };

  const handleVerify = async () => {
    const otpCode = otp.join('');
    
    if (otpCode.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    setIsLoading(true);
    try {
      // Use the purpose from URL params (login or verification)
      const response = await authApi.verifyOTP({ 
        phone: verificationType === 'phone' ? identifier : undefined, 
        email: verificationType === 'email' ? identifier : undefined,
        otp: otpCode, 
        purpose: purpose === 'login' ? 'login' : 'verification' 
      });
      
      if (response.data.success) {
        const { user, token } = response.data.data;
        setAuth(user, token);
        toast.success(`${verificationType === 'email' ? 'Email' : 'Phone'} verified successfully!`);
        
        // Redirect based on role
        switch (user.role) {
          case 'ADMIN':
            router.push('/admin');
            break;
          case 'PROVIDER':
            // Check if provider needs to complete profile setup
            if (user.provider && !user.provider.isProfileComplete) {
              router.push('/provider/setup');
            } else {
              router.push('/provider/dashboard');
            }
            break;
          default:
            router.push('/dashboard');
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Invalid OTP');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (otp.every(digit => digit !== '')) {
      handleVerify();
    }
  }, [otp]);

  return (
    <div className="min-h-screen bg-secondary-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-bold text-primary-600">
            KaamSetu
          </Link>
          <h2 className="mt-4 text-2xl font-bold text-secondary-900">
            Verify Your {verificationType === 'email' ? 'Email' : 'Phone'}
          </h2>
          <p className="mt-2 text-secondary-600">
            We&apos;ve sent a 6-digit code to
          </p>
          <p className="font-semibold text-secondary-900">
            {verificationType === 'email' ? identifier : `+91 ${identifier}`}
          </p>
          <p className="mt-2 text-sm text-amber-600">
            {verificationType === 'email' 
              ? '(Check your email inbox or spam folder for the OTP)' 
              : '(Check your terminal/console for the OTP)'}
          </p>
        </div>

        <div className="card p-8">
          <div className="flex justify-center gap-2 mb-6">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="w-12 h-14 text-center text-2xl font-bold border-2 border-secondary-200 rounded-lg 
                         focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
              />
            ))}
          </div>

          <button
            onClick={handleVerify}
            disabled={isLoading || otp.some(d => !d)}
            className="btn btn-primary w-full py-3"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={18} />
                Verifying...
              </>
            ) : (
              'Verify OTP'
            )}
          </button>

          <div className="mt-6 text-center">
            <p className="text-secondary-600 text-sm">
              Didn&apos;t receive the code?{' '}
              {canResend ? (
                <button
                  onClick={handleResendOtp}
                  className="text-primary-600 font-medium hover:underline"
                >
                  Resend OTP
                </button>
              ) : (
                <span className="text-secondary-400">
                  Resend in {resendTimer}s
                </span>
              )}
            </p>
          </div>

          <Link
            href="/login"
            className="mt-6 flex items-center justify-center text-secondary-600 hover:text-secondary-900"
          >
            <ArrowLeft size={18} className="mr-2" />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
      </div>
    }>
      <VerifyOTPContent />
    </Suspense>
  );
}
