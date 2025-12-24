'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

interface LoginForm {
  identifier: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const loginData = loginMethod === 'email' 
        ? { email: data.identifier, password: data.password }
        : { phone: data.identifier, password: data.password };
        
      const response = await authApi.login(loginData);

      if (response.data.success) {
        const { user, token } = response.data.data;
        
        if (response.data.data.requiresVerification) {
          const verifyParam = loginMethod === 'email' 
            ? `email=${encodeURIComponent(data.identifier)}`
            : `phone=${data.identifier}`;
          toast.error(`Please verify your ${loginMethod} first`);
          router.push(`/verify-otp?${verifyParam}&purpose=login`);
          return;
        }

        setAuth(user, token);
        toast.success('Login successful!');
        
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
      const errorData = error.response?.data;
      
      if (errorData?.data?.requiresVerification) {
        const verifyParam = loginMethod === 'email' 
          ? `email=${encodeURIComponent(data.identifier)}`
          : `phone=${data.identifier}`;
        toast.error(`Please verify your ${loginMethod} first`);
        router.push(`/verify-otp?${verifyParam}&purpose=login`);
        return;
      }
      
      // Show specific error message from API
      toast.error(errorData?.error || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-bold text-primary-600">
            KaamSetu
          </Link>
          <h2 className="mt-4 text-2xl font-bold text-secondary-900">
            Welcome back
          </h2>
          <p className="mt-2 text-secondary-600">
            Sign in to your account
          </p>
        </div>

        <div className="card p-8">
          {/* Login Method Toggle */}
          <div className="flex rounded-lg bg-secondary-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => setLoginMethod('email')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                loginMethod === 'email'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-secondary-600 hover:text-secondary-900'
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('phone')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                loginMethod === 'phone'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-secondary-600 hover:text-secondary-900'
              }`}
            >
              Phone
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">{loginMethod === 'email' ? 'Email' : 'Phone Number'}</label>
              <input
                type={loginMethod === 'email' ? 'email' : 'tel'}
                className="input mt-1"
                placeholder={loginMethod === 'email' ? 'john@example.com' : '9876543210'}
                {...register('identifier', {
                  required: `${loginMethod === 'email' ? 'Email' : 'Phone number'} is required`,
                  pattern: loginMethod === 'email' 
                    ? {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Enter a valid email address',
                      }
                    : {
                        value: /^[6-9]\d{9}$/,
                        message: 'Enter a valid 10-digit Indian phone number',
                      },
                })}
              />
              {errors.identifier && (
                <p className="text-red-500 text-xs mt-1">{errors.identifier.message}</p>
              )}
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input mt-1 pr-10"
                  placeholder="••••••••"
                  {...register('password', {
                    required: 'Password is required',
                  })}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input type="checkbox" className="rounded border-secondary-300 text-primary-600" />
                <span className="ml-2 text-sm text-secondary-600">Remember me</span>
              </label>
              <Link href="/forgot-password" className="text-sm text-primary-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full py-3 mt-6"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={18} />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-secondary-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-secondary-500">New to KaamSetu?</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <Link href="/register" className="btn btn-outline py-2 text-center">
                Customer
              </Link>
              <Link href="/register?role=PROVIDER" className="btn btn-outline py-2 text-center">
                Provider
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
