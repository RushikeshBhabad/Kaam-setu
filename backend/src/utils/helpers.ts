import redis from '../config/redis';
import config from '../config';

export const generateOTP = (): string => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  return otp;
};

export const storeOTP = async (
  identifier: string,
  otp: string,
  purpose: string
): Promise<void> => {
  const key = `otp:${purpose}:${identifier}`;
  const expirySeconds = config.otp.expiryMinutes * 60;
  
  await redis.set(key, otp, 'EX', expirySeconds);
  
  // Console-based OTP for local development
  console.log('\n');
  console.log('═══════════════════════════════════════════');
  console.log('📱 OTP for Local Development');
  console.log('═══════════════════════════════════════════');
  console.log(`   Phone/Email: ${identifier}`);
  console.log(`   Purpose: ${purpose}`);
  console.log(`   OTP: ${otp}`);
  console.log(`   Expires in: ${config.otp.expiryMinutes} minutes`);
  console.log('═══════════════════════════════════════════');
  console.log('\n');
};

export const verifyOTP = async (
  identifier: string,
  otp: string,
  purpose: string
): Promise<boolean> => {
  const key = `otp:${purpose}:${identifier}`;
  const storedOTP = await redis.get(key);
  
  if (!storedOTP) {
    return false;
  }
  
  if (storedOTP !== otp) {
    return false;
  }
  
  // Delete OTP after successful verification
  await redis.del(key);
  return true;
};

export const formatPhoneNumber = (phone: string): string => {
  // Remove any non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // If starts with 91 and has 12 digits, return last 10
  if (digits.startsWith('91') && digits.length === 12) {
    return digits.slice(2);
  }
  
  // If has 10 digits, return as is
  if (digits.length === 10) {
    return digits;
  }
  
  return digits;
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const generateBookingNumber = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KS${timestamp}${random}`;
};

export const generatePaymentNumber = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PAY${timestamp}${random}`;
};

export const calculatePlatformFee = (amount: number): number => {
  return Math.round((amount * config.platform.commission) / 100);
};

export const getTimeSlotLabel = (slot: string): string => {
  const labels: Record<string, string> = {
    MORNING: '9:00 AM - 12:00 PM',
    AFTERNOON: '12:00 PM - 4:00 PM',
    EVENING: '4:00 PM - 8:00 PM',
  };
  return labels[slot] || slot;
};

export const isValidDate = (dateString: string): boolean => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
};

export const isFutureDate = (dateString: string): boolean => {
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date >= today;
};
