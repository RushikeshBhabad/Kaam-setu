'use client';

import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { paymentApi } from '@/lib/api';

// Razorpay types
declare global {
  interface Window {
    Razorpay: any;
  }
}

interface RazorpayPaymentData {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  paymentId?: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: any) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

export const useRazorpay = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  // Load Razorpay script
  const loadScript = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        setIsScriptLoaded(true);
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => {
        setIsScriptLoaded(true);
        resolve(true);
      };
      script.onerror = () => {
        console.error('Failed to load Razorpay script');
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }, []);

  // Open Razorpay checkout
  const openPayment = useCallback(async (
    paymentData: RazorpayPaymentData,
    userDetails?: { name?: string; email?: string; phone?: string },
    onSuccess?: (response: any) => void,
    onFailure?: (error: any) => void
  ) => {
    setIsLoading(true);

    try {
      const scriptLoaded = await loadScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway');
        onFailure?.({ error: 'Script load failed' });
        setIsLoading(false);
        return;
      }

      const options: RazorpayOptions = {
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'KaamSetu',
        description: 'Service Payment',
        order_id: paymentData.orderId,
        handler: async (response: any) => {
          try {
            // Verify payment on backend
            const verifyResponse = await paymentApi.verifyRazorpay({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId: paymentData.paymentId,
            });

            if (verifyResponse.data.success) {
              toast.success('Payment successful!');
              onSuccess?.(verifyResponse.data);
            } else {
              toast.error('Payment verification failed');
              onFailure?.({ error: 'Verification failed' });
            }
          } catch (error: any) {
            console.error('Payment verification error:', error);
            toast.error(error.response?.data?.error || 'Payment verification failed');
            onFailure?.(error);
          }
          setIsLoading(false);
        },
        prefill: {
          name: userDetails?.name || '',
          email: userDetails?.email || '',
          contact: userDetails?.phone || '',
        },
        theme: {
          color: '#2563eb', // Primary blue color
        },
        modal: {
          ondismiss: () => {
            toast.error('Payment cancelled');
            onFailure?.({ error: 'Payment cancelled' });
            setIsLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Razorpay error:', error);
      toast.error('Failed to initialize payment');
      onFailure?.(error);
      setIsLoading(false);
    }
  }, [loadScript]);

  return {
    isLoading,
    isScriptLoaded,
    loadScript,
    openPayment,
  };
};

export default useRazorpay;
