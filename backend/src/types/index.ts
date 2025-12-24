// Define enum types locally since Prisma exports them under $Enums namespace
type UserRole = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
type UserStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'BANNED';
type BookingStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ON_THE_WAY' | 'WORK_STARTED' | 'WORK_COMPLETED' | 'PAYMENT_PENDING' | 'COMPLETED' | 'CANCELLED' | 'DISPUTED';
type PaymentStatus = 'PENDING' | 'HELD_IN_ESCROW' | 'RELEASED' | 'REFUNDED' | 'FAILED';

// User Types
export interface UserPayload {
  id: string;
  email: string | null;
  phone: string;
  role: UserRole;
  status: UserStatus;
}

export interface JwtPayload {
  userId: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

// Request Types
export interface AuthRequest extends Express.Request {
  user?: UserPayload;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Auth Types
export interface RegisterInput {
  phone: string;
  email?: string;
  password: string;
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  role: UserRole;
  pincode?: string;
  address?: string;
}

export interface LoginInput {
  phone: string;
  password: string;
}

export interface OtpVerifyInput {
  phone: string;
  otp: string;
  purpose: 'register' | 'login' | 'reset_password';
}

// Provider Types
export interface ProviderProfileInput {
  businessName?: string;
  bio?: string;
  experience?: number;
  visitCharge?: number;
  serviceRadius?: number;
  serviceCategories?: string[];
}

export interface AvailabilityInput {
  date: string; // YYYY-MM-DD
  slots: {
    timeSlot: 'MORNING' | 'AFTERNOON' | 'EVENING';
    isAvailable: boolean;
  }[];
}

// Booking Types
export interface CreateBookingInput {
  providerId: string;
  serviceTypeId: string;
  scheduledDate: string; // YYYY-MM-DD
  timeSlot: 'MORNING' | 'AFTERNOON' | 'EVENING';
  problemTitle: string;
  problemDescription: string;
  serviceAddress: string;
  serviceCity: string;
  servicePincode: string;
}

export interface UpdateBookingStatusInput {
  status: BookingStatus;
  serviceCharge?: number;
  cancelReason?: string;
}

// Payment Types
export interface InitiatePaymentInput {
  bookingId: string;
  paymentType: 'VISIT_CHARGE' | 'SERVICE_CHARGE';
}

export interface MockPaymentInput {
  paymentId: string;
  success: boolean;
}

// Chat Types
export interface SendMessageInput {
  chatId: string;
  content: string;
  messageType?: 'text' | 'image' | 'price_proposal' | 'price_approval';
  metadata?: Record<string, unknown>;
}

// Review Types
export interface CreateReviewInput {
  bookingId: string;
  rating: number;
  comment?: string;
  punctualityRating?: number;
  qualityRating?: number;
  behaviorRating?: number;
}

// Filter Types
export interface ProviderFilterInput {
  city?: string;
  serviceCategory?: string;
  minRating?: number;
  maxVisitCharge?: number;
  isAvailable?: boolean;
  date?: string;
  timeSlot?: string;
}

// Socket Types
export interface SocketUser {
  id: string;
  socketId: string;
  role: UserRole;
}
