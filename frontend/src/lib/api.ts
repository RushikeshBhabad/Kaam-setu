import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: { phone?: string; email?: string; password: string }) => api.post('/auth/login', data),
  verifyOTP: (data: { phone?: string; email?: string; otp: string; purpose: string }) => api.post('/auth/verify-otp', data),
  resendOTP: (data: { phone?: string; email?: string; purpose: string }) => api.post('/auth/resend-otp', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.put('/auth/change-password', data),
};

// Provider API
export const providerApi = {
  search: (params: any) => api.get('/providers/search', { params }),
  getProfile: (providerId: string) => api.get(`/providers/${providerId}`),
  getAvailability: (providerId: string, startDate?: string, endDate?: string) => 
    api.get(`/providers/${providerId}/availability`, { params: { startDate, endDate } }),
  getDashboard: () => api.get('/providers/me/dashboard'),
  updateProfile: (data: any) => api.put('/providers/me/profile', data),
  setAvailability: (data: any) => api.put('/providers/me/availability', data),
  toggleStatus: (isAvailable: boolean) => api.put('/providers/me/status', { isAvailable }),
  getBookings: (params?: any) => api.get('/providers/me/bookings', { params }),
  updateBookingStatus: (bookingId: string, data: any) => 
    api.put(`/providers/me/bookings/${bookingId}/status`, data),
  uploadIdProof: (data: any) => api.post('/providers/me/id-proof', data),
  getServiceTypes: () => api.get('/bookings/services'),
  completeSetup: () => api.post('/providers/me/complete-setup'),
};

// Booking API
export const bookingApi = {
  getServices: () => api.get('/bookings/services'),
  create: (data: any) => api.post('/bookings', data),
  getMyBookings: (params?: any) => api.get('/bookings/my-bookings', { params }),
  getDetails: (bookingId: string) => api.get(`/bookings/${bookingId}`),
  cancel: (bookingId: string, reason?: string) => api.post(`/bookings/${bookingId}/cancel`, { cancelReason: reason }),
  approvePrice: (bookingId: string) => api.post(`/bookings/${bookingId}/approve-price`),
};

// Payment API
export const paymentApi = {
  initiate: (data: { bookingId: string; paymentType: string }) => api.post('/payments/initiate', data),
  completeMock: (paymentId: string, success: boolean) => api.post(`/payments/${paymentId}/mock-complete`, { success }),
  getHistory: (params?: any) => api.get('/payments/history', { params }),
  getWallet: () => api.get('/payments/wallet'),
  withdraw: (amount: number) => api.post('/payments/wallet/withdraw', { amount }),
  // Razorpay
  getRazorpayKey: () => api.get('/payments/razorpay/key'),
  verifyRazorpay: (data: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; paymentId?: string }) => 
    api.post('/payments/razorpay/verify', data),
};

// Chat API
export const chatApi = {
  getChats: () => api.get('/chats'),
  getByBooking: (bookingId: string) => api.get(`/chats/booking/${bookingId}`),
  getMessages: (chatId: string, before?: string) => api.get(`/chats/${chatId}/messages`, { params: { before } }),
  sendMessage: (chatId: string, data: any) => api.post(`/chats/${chatId}/messages`, data),
};

// Review API
export const reviewApi = {
  create: (data: any) => api.post('/reviews', data),
  getProviderReviews: (providerId: string, params?: any) => api.get(`/reviews/provider/${providerId}`, { params }),
  getMyReviews: (params?: any) => api.get('/reviews/my-reviews', { params }),
};

// Admin API
export const adminApi = {
  getProviders: (params?: any) => api.get('/admin/providers', { params }),
  verifyProvider: (providerId: string, data: any) => api.post(`/admin/providers/${providerId}/verify`, data),
  updateUserStatus: (userId: string, data: any) => api.put(`/admin/users/${userId}/status`, data),
  getDisputes: (params?: any) => api.get('/admin/disputes', { params }),
  resolveDispute: (disputeId: string, data: any) => api.post(`/admin/disputes/${disputeId}/resolve`, data),
  getAnalytics: () => api.get('/admin/analytics'),
  getServices: () => api.get('/admin/services'),
  updateService: (serviceId: string, data: any) => api.put(`/admin/services/${serviceId}`, data),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data: any) => api.put('/admin/settings', data),
};

export default api;
