'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  Calendar, Clock, User, MapPin, Star, MessageCircle, Phone,
  ArrowLeft, Loader2, CheckCircle, XCircle, IndianRupee, AlertTriangle,
  CreditCard
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { bookingApi, paymentApi, reviewApi } from '@/lib/api';
import { useRazorpay } from '@/hooks/useRazorpay';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  ACCEPTED: 'bg-blue-100 text-blue-700 border-blue-300',
  ON_THE_WAY: 'bg-indigo-100 text-indigo-700 border-indigo-300',
  WORK_STARTED: 'bg-purple-100 text-purple-700 border-purple-300',
  WORK_COMPLETED: 'bg-teal-100 text-teal-700 border-teal-300',
  PAYMENT_PENDING: 'bg-orange-100 text-orange-700 border-orange-300',
  COMPLETED: 'bg-green-100 text-green-700 border-green-300',
  CANCELLED: 'bg-red-100 text-red-700 border-red-300',
  REJECTED: 'bg-gray-100 text-gray-700 border-gray-300',
};

const STATUS_STEPS = ['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'WORK_STARTED', 'WORK_COMPLETED', 'COMPLETED'];

export default function BookingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const bookingId = params.id as string;
  const queryClient = useQueryClient();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'mock' | null>(null);
  const [paymentType, setPaymentType] = useState<'VISIT_CHARGE' | 'SERVICE_CHARGE'>('VISIT_CHARGE');
  const { openPayment: openRazorpay, isLoading: isRazorpayLoading } = useRazorpay();

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, _hasHydrated, router]);

  const { data: bookingData, isLoading } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => bookingApi.getDetails(bookingId),
    enabled: !!bookingId && isAuthenticated,
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => bookingApi.cancel(bookingId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      toast.success('Booking cancelled');
      setShowCancelModal(false);
    },
    onError: () => {
      toast.error('Failed to cancel booking');
    },
  });

  const paymentMutation = useMutation({
    mutationFn: (type: 'VISIT_CHARGE' | 'SERVICE_CHARGE') => paymentApi.initiate({ bookingId, paymentType: type }),
    onSuccess: async (response) => {
      const paymentData = response.data.data;
      
      // Check if Razorpay is configured
      if (paymentData.paymentMethod === 'razorpay' && paymentData.razorpay) {
        setPaymentMethod('razorpay');
        // Open Razorpay checkout
        openRazorpay(
          {
            orderId: paymentData.razorpay.orderId,
            amount: paymentData.razorpay.amount,
            currency: paymentData.razorpay.currency,
            keyId: paymentData.razorpay.keyId,
            paymentId: paymentData.payment.id,
          },
          {
            name: `${user?.firstName} ${user?.lastName}`,
            email: user?.email,
            phone: user?.phone,
          },
          () => {
            // On success
            queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
            setShowPaymentModal(false);
            setPaymentMethod(null);
          },
          () => {
            // On failure
            setPaymentMethod(null);
          }
        );
      } else {
        // Use mock payment
        setPaymentMethod('mock');
        const paymentId = paymentData.payment.id;
        await paymentApi.completeMock(paymentId, true);
        queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
        toast.success('Payment successful!');
        setShowPaymentModal(false);
        setPaymentMethod(null);
      }
    },
    onError: () => {
      toast.error('Payment failed');
      setPaymentMethod(null);
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () => reviewApi.create({
      bookingId,
      rating: reviewRating,
      comment: reviewComment,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      toast.success('Review submitted!');
      setShowReviewModal(false);
    },
    onError: () => {
      toast.error('Failed to submit review');
    },
  });

  const booking = bookingData?.data?.data;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-secondary-900 mb-4">Booking not found</h1>
        <Link href="/bookings" className="btn btn-primary">
          View Bookings
        </Link>
      </div>
    );
  }

  const isCustomer = user?.id === booking.customerId;
  const isProvider = user?.id === booking.provider?.userId;
  const currentStep = STATUS_STEPS.indexOf(booking.status);

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <button onClick={() => router.back()} className="mr-4 p-2 hover:bg-secondary-100 rounded-lg">
              <ArrowLeft size={24} />
            </button>
            <h1 className="font-semibold text-lg">Booking Details</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Card */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold">{booking.serviceType?.name}</h2>
                  <p className="text-secondary-500">Booking ID: {booking.id.slice(0, 8)}</p>
                </div>
                <span className={`px-4 py-2 rounded-full font-medium border ${STATUS_COLORS[booking.status]}`}>
                  {booking.status.replace('_', ' ')}
                </span>
              </div>

              {/* Progress Steps */}
              {booking.status !== 'CANCELLED' && (
                <div className="flex items-center justify-between mb-6">
                  {STATUS_STEPS.map((step, index) => (
                    <div key={step} className="flex items-center flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        index <= currentStep 
                          ? 'bg-primary-600 text-white' 
                          : 'bg-secondary-200 text-secondary-500'
                      }`}>
                        {index < currentStep ? '✓' : index + 1}
                      </div>
                      {index < STATUS_STEPS.length - 1 && (
                        <div className={`flex-1 h-1 mx-2 ${
                          index < currentStep ? 'bg-primary-600' : 'bg-secondary-200'
                        }`} />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Schedule Info */}
              <div className="grid md:grid-cols-2 gap-4 p-4 bg-secondary-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Calendar className="text-primary-600" size={20} />
                  <div>
                    <div className="text-sm text-secondary-500">Date</div>
                    <div className="font-medium">
                      {new Date(booking.scheduledDate).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="text-primary-600" size={20} />
                  <div>
                    <div className="text-sm text-secondary-500">Time Slot</div>
                    <div className="font-medium">
                      {booking.timeSlot?.replace('SLOT_', '').replace('_', ' - ')}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="card p-6">
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <MapPin size={18} className="text-primary-600" />
                Service Location
              </h3>
              <p className="text-secondary-600">{booking.address}</p>
            </div>

            {/* Description */}
            <div className="card p-6">
              <h3 className="font-bold mb-3">Problem Description</h3>
              <p className="text-secondary-600">{booking.description}</p>
            </div>

            {/* Review Section */}
            {booking.status === 'COMPLETED' && booking.review && (
              <div className="card p-6">
                <h3 className="font-bold mb-3">Your Review</h3>
                <div className="flex items-center gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      className={i < booking.review.rating ? 'text-yellow-500' : 'text-secondary-200'}
                      fill={i < booking.review.rating ? 'currentColor' : 'none'}
                    />
                  ))}
                </div>
                <p className="text-secondary-600">{booking.review.comment}</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Provider/Customer Card */}
            <div className="card p-6">
              <h3 className="font-bold mb-4">
                {isCustomer ? 'Service Provider' : 'Customer'}
              </h3>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center">
                  <User size={24} className="text-primary-600" />
                </div>
                <div>
                  <div className="font-medium text-lg">
                    {isCustomer ? booking.provider?.user?.name : booking.customer?.name}
                  </div>
                  {isCustomer && booking.provider?.isVerified && (
                    <span className="text-green-600 text-sm flex items-center gap-1">
                      <CheckCircle size={14} />
                      Verified
                    </span>
                  )}
                </div>
              </div>
              {isCustomer && (
                <div className="flex items-center gap-2 mb-4">
                  <Star size={16} className="text-yellow-500" fill="currentColor" />
                  <span className="font-medium">{booking.provider?.averageRating?.toFixed(1) || '0.0'}</span>
                  <span className="text-secondary-500">({booking.provider?.totalReviews || 0} reviews)</span>
                </div>
              )}
              <div className="flex gap-2">
                <Link 
                  href={`/chats?booking=${bookingId}`}
                  className="btn btn-outline flex-1 flex items-center justify-center gap-2"
                >
                  <MessageCircle size={18} />
                  Chat
                </Link>
                <button className="btn btn-outline flex items-center justify-center gap-2">
                  <Phone size={18} />
                </button>
              </div>
            </div>

            {/* Payment Card */}
            <div className="card p-6">
              <h3 className="font-bold mb-4">Payment Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-secondary-600">Visit Charge</span>
                  <span>₹{booking.visitCharge || 0}</span>
                </div>
                {booking.serviceCharge > 0 && (
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Service Charge</span>
                    <span>₹{booking.serviceCharge}</span>
                  </div>
                )}
                <hr />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-primary-600">₹{(booking.visitCharge || 0) + (booking.serviceCharge || 0)}</span>
                </div>
                <div className="text-xs text-secondary-500">
                  * Platform fee included in charges
                </div>
              </div>

              {/* Payment Status */}
              <div className="mt-4 p-3 rounded-lg bg-secondary-50">
                <div className="flex items-center gap-2">
                  {(() => {
                    // Check payments array (backend returns 'payments')
                    const payments = booking.payments || (booking.payment ? [booking.payment] : []);
                    const visitChargePayment = payments.find((p: { paymentType: string }) => p.paymentType === 'VISIT_CHARGE');
                    const serviceChargePayment = payments.find((p: { paymentType: string }) => p.paymentType === 'SERVICE_CHARGE');
                    
                    const visitPaid = visitChargePayment?.status === 'COMPLETED' || visitChargePayment?.status === 'ESCROW';
                    const servicePaid = serviceChargePayment?.status === 'COMPLETED';
                    
                    // If booking is COMPLETED, payment must have been done
                    if (booking.status === 'COMPLETED') {
                      return (
                        <>
                          <CheckCircle className="text-green-600" size={18} />
                          <span className="text-green-600 font-medium">Payment Complete</span>
                        </>
                      );
                    } else if (serviceChargePayment?.status === 'ESCROW') {
                      return (
                        <>
                          <Clock className="text-yellow-600" size={18} />
                          <span className="text-yellow-600 font-medium">Service Payment in Escrow</span>
                        </>
                      );
                    } else if (visitPaid && !servicePaid && ['WORK_COMPLETED', 'PAYMENT_PENDING'].includes(booking.status)) {
                      return (
                        <>
                          <AlertTriangle className="text-yellow-600" size={18} />
                          <span className="text-yellow-600 font-medium">Service Charge Pending</span>
                        </>
                      );
                    } else if (visitPaid) {
                      return (
                        <>
                          <CheckCircle className="text-green-600" size={18} />
                          <span className="text-green-600 font-medium">Visit Charge Paid</span>
                        </>
                      );
                    } else {
                      return (
                        <>
                          <AlertTriangle className="text-yellow-600" size={18} />
                          <span className="text-yellow-600 font-medium">Payment Pending</span>
                        </>
                      );
                    }
                  })()}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {/* Visit Charge Payment - After booking is accepted */}
              {isCustomer && booking.status === 'ACCEPTED' && (
                <button 
                  onClick={() => {
                    setPaymentType('VISIT_CHARGE');
                    setShowPaymentModal(true);
                  }}
                  className="btn btn-primary w-full py-3 flex items-center justify-center gap-2"
                >
                  <CreditCard size={18} />
                  Pay Visit Charge (₹{booking.visitCharge})
                </button>
              )}

              {/* Service Charge Payment - After work is completed */}
              {isCustomer && ['WORK_COMPLETED', 'PAYMENT_PENDING'].includes(booking.status) && (
                <button 
                  onClick={() => {
                    setPaymentType('SERVICE_CHARGE');
                    setShowPaymentModal(true);
                  }}
                  className="btn btn-primary w-full py-3 flex items-center justify-center gap-2"
                >
                  <CreditCard size={18} />
                  Pay Total Amount (₹{(booking.visitCharge || 0) + (booking.serviceCharge || 0)})
                </button>
              )}

              {isCustomer && booking.status === 'COMPLETED' && !booking.review && (
                <button 
                  onClick={() => setShowReviewModal(true)}
                  className="btn btn-primary w-full py-3"
                >
                  Leave Review
                </button>
              )}

              {['PENDING', 'ACCEPTED'].includes(booking.status) && (
                <button 
                  onClick={() => setShowCancelModal(true)}
                  className="btn btn-outline w-full py-3 text-red-600 border-red-200 hover:bg-red-50"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Cancel Booking</h2>
            <p className="text-secondary-600 mb-4">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>
            <textarea
              className="input w-full mb-4"
              rows={3}
              placeholder="Reason for cancellation (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3">
              <button 
                onClick={() => setShowCancelModal(false)}
                className="btn btn-outline flex-1"
              >
                Keep Booking
              </button>
              <button 
                onClick={() => cancelMutation.mutate(cancelReason)}
                disabled={cancelMutation.isPending}
                className="btn bg-red-600 text-white hover:bg-red-700 flex-1"
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">
              {paymentType === 'VISIT_CHARGE' ? 'Pay Visit Charge' : 'Complete Payment'}
            </h2>
            <div className="text-center py-6">
              <div className="text-4xl font-bold text-primary-600 mb-2">
                ₹{paymentType === 'VISIT_CHARGE' 
                  ? booking.visitCharge 
                  : ((booking.visitCharge || 0) + (booking.serviceCharge || 0))}
              </div>
              {paymentType === 'SERVICE_CHARGE' && (
                <div className="text-sm text-secondary-600 mb-2">
                  (Visit: ₹{booking.visitCharge || 0} + Service: ₹{booking.serviceCharge || 0})
                </div>
              )}
              <p className="text-secondary-500">
                {paymentType === 'VISIT_CHARGE' 
                  ? 'This charge covers the provider visit. Service charges will be billed separately after work completion.'
                  : 'This is the total payment for the completed service including visit and service charges.'}
              </p>
            </div>
            
            {paymentMethod === 'razorpay' && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4 text-sm">
                <p className="text-blue-800 flex items-center gap-2">
                  <Loader2 className="animate-spin" size={16} />
                  <span>Opening Razorpay checkout...</span>
                </p>
              </div>
            )}
            
            {paymentMethod === 'mock' && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4 text-sm">
                <p className="text-yellow-800">
                  <strong>Demo Mode:</strong> Processing mock payment...
                </p>
              </div>
            )}
            
            {!paymentMethod && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg mb-4 text-sm">
                <p className="text-green-800">
                  🔒 Secure payment powered by Razorpay. Your payment details are encrypted.
                </p>
              </div>
            )}
            
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentMethod(null);
                }}
                disabled={paymentMutation.isPending || isRazorpayLoading}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => paymentMutation.mutate(paymentType)}
                disabled={paymentMutation.isPending || isRazorpayLoading}
                className="btn btn-primary flex-1"
              >
                {paymentMutation.isPending || isRazorpayLoading ? (
                  <>
                    <Loader2 className="animate-spin mr-2" size={16} />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard size={16} className="mr-2" />
                    Pay Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Rate Your Experience</h2>
            <div className="flex justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                >
                  <Star
                    size={32}
                    className={star <= reviewRating ? 'text-yellow-500' : 'text-secondary-200'}
                    fill={star <= reviewRating ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
            <textarea
              className="input w-full mb-4"
              rows={4}
              placeholder="Share your experience..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
            <div className="flex gap-3">
              <button 
                onClick={() => setShowReviewModal(false)}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={() => reviewMutation.mutate()}
                disabled={reviewMutation.isPending || !reviewComment.trim()}
                className="btn btn-primary flex-1"
              >
                {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
