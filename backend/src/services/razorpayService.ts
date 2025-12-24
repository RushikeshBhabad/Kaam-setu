import Razorpay from 'razorpay';
import crypto from 'crypto';
import config from '../config';

// Lazy-load Razorpay instance to avoid errors if not configured
let razorpayInstance: Razorpay | null = null;

const getRazorpay = (): Razorpay | null => {
  if (!config.razorpay.keyId || !config.razorpay.keySecret) {
    return null;
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret,
    });
  }
  return razorpayInstance;
};

// Verify Razorpay configuration
export const verifyRazorpayConfig = (): boolean => {
  if (!config.razorpay.keyId || !config.razorpay.keySecret) {
    console.log('⚠️ Razorpay not configured - using mock payments');
    return false;
  }
  console.log('✅ Razorpay configured');
  return true;
};

// Create Razorpay Order
export interface CreateOrderParams {
  amount: number; // Amount in INR (will be converted to paise)
  currency?: string;
  receipt: string;
  notes?: { [key: string]: string };
}

export interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
  created_at: number;
}

export const createOrder = async (params: CreateOrderParams): Promise<RazorpayOrder> => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }
  
  const { amount, currency = 'INR', receipt, notes = {} } = params;
  
  // Convert amount to paise (Razorpay expects amount in smallest currency unit)
  const amountInPaise = Math.round(amount * 100);
  
  const options = {
    amount: amountInPaise,
    currency,
    receipt,
    notes,
  };

  try {
    const order = await razorpay.orders.create(options) as RazorpayOrder;
    console.log(`📦 Razorpay order created: ${order.id}`);
    return order;
  } catch (error: any) {
    console.error('Failed to create Razorpay order:', error);
    throw new Error(`Failed to create payment order: ${error.message}`);
  }
};

// Verify Payment Signature
export interface VerifyPaymentParams {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export const verifyPaymentSignature = (params: VerifyPaymentParams): boolean => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = params;
  
  // Generate expected signature
  const body = razorpay_order_id + '|' + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(body)
    .digest('hex');
  
  const isValid = expectedSignature === razorpay_signature;
  
  if (isValid) {
    console.log(`✅ Payment signature verified for order: ${razorpay_order_id}`);
  } else {
    console.log(`❌ Payment signature verification failed for order: ${razorpay_order_id}`);
  }
  
  return isValid;
};

// Fetch Payment Details
export const fetchPayment = async (paymentId: string) => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }
  
  try {
    const payment = await razorpay.payments.fetch(paymentId);
    return payment;
  } catch (error: any) {
    console.error('Failed to fetch payment:', error);
    throw new Error(`Failed to fetch payment: ${error.message}`);
  }
};

// Fetch Order Details
export const fetchOrder = async (orderId: string) => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }
  
  try {
    const order = await razorpay.orders.fetch(orderId);
    return order;
  } catch (error: any) {
    console.error('Failed to fetch order:', error);
    throw new Error(`Failed to fetch order: ${error.message}`);
  }
};

// Refund Payment
export interface RefundParams {
  paymentId: string;
  amount?: number; // Amount in INR (optional - full refund if not specified)
  notes?: { [key: string]: string };
}

export const refundPayment = async (params: RefundParams) => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }
  
  const { paymentId, amount, notes = {} } = params;
  
  try {
    const refundOptions: any = {
      notes,
    };
    
    if (amount) {
      refundOptions.amount = Math.round(amount * 100); // Convert to paise
    }
    
    const refund = await razorpay.payments.refund(paymentId, refundOptions);
    console.log(`💸 Refund initiated: ${refund.id}`);
    return refund;
  } catch (error: any) {
    console.error('Failed to refund payment:', error);
    throw new Error(`Failed to refund: ${error.message}`);
  }
};

// Generate Mock Order (for testing without Razorpay config)
export const createMockOrder = (params: CreateOrderParams): RazorpayOrder => {
  const mockOrderId = `order_mock_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  
  return {
    id: mockOrderId,
    entity: 'order',
    amount: Math.round(params.amount * 100),
    amount_paid: 0,
    amount_due: Math.round(params.amount * 100),
    currency: params.currency || 'INR',
    receipt: params.receipt,
    status: 'created',
    created_at: Math.floor(Date.now() / 1000),
  };
};

// Get Razorpay Key ID for frontend
export const getKeyId = (): string => {
  return config.razorpay.keyId;
};

export default {
  verifyRazorpayConfig,
  createOrder,
  verifyPaymentSignature,
  fetchPayment,
  fetchOrder,
  refundPayment,
  createMockOrder,
  getKeyId,
};
