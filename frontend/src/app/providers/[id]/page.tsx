'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { 
  Star, MapPin, Clock, CheckCircle, Calendar, MessageCircle,
  User, ArrowLeft, Loader2, Phone, Mail, Briefcase, Shield
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi, bookingApi, chatApi } from '@/lib/api';

const TIME_SLOTS = [
  { value: 'MORNING', label: '8:00 AM - 12:00 PM' },
  { value: 'AFTERNOON', label: '12:00 PM - 4:00 PM' },
  { value: 'EVENING', label: '4:00 PM - 8:00 PM' },
];

interface BookingForm {
  serviceTypeId: string;
  scheduledDate: string;
  timeSlot: string;
  problemTitle: string;
  problemDescription: string;
  serviceAddress: string;
  serviceCity: string;
  servicePincode: string;
}

export default function ProviderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const providerId = params.id as string;
  const { user, isAuthenticated } = useAuthStore();
  
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<BookingForm>();
  const selectedDate = watch('scheduledDate');

  const { data: providerData, isLoading } = useQuery({
    queryKey: ['provider', providerId],
    queryFn: () => providerApi.getProfile(providerId),
    enabled: !!providerId,
  });

  const { data: availabilityData } = useQuery({
    queryKey: ['providerAvailability', providerId, selectedDate],
    queryFn: () => providerApi.getAvailability(providerId, selectedDate),
    enabled: !!providerId && !!selectedDate,
  });

  const provider = providerData?.data?.data;
  const availableSlots = availabilityData?.data?.data?.availableSlots || [];

  const onBookingSubmit = async (data: BookingForm) => {
    if (!isAuthenticated) {
      toast.error('Please login to book a service');
      router.push('/login');
      return;
    }

    setIsBooking(true);
    try {
      const response = await bookingApi.create({
        providerId,
        serviceTypeId: data.serviceTypeId,
        scheduledDate: data.scheduledDate,
        timeSlot: data.timeSlot,
        problemTitle: data.problemTitle,
        problemDescription: data.problemDescription,
        serviceAddress: data.serviceAddress,
        serviceCity: data.serviceCity,
        servicePincode: data.servicePincode,
      });

      if (response.data.success) {
        toast.success('Booking request sent!');
        setShowBookingModal(false);
        router.push(`/bookings/${response.data.data.id}`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create booking');
    } finally {
      setIsBooking(false);
    }
  };

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to chat');
      router.push('/login');
      return;
    }

    try {
      // Get or create chat with provider
      const response = await chatApi.getChats();
      const existingChat = response.data.data?.find(
        (chat: any) => chat.provider?.id === providerId
      );
      
      if (existingChat) {
        router.push(`/chats/${existingChat.id}`);
      } else {
        // Need to create a booking first to chat
        toast.error('Create a booking first to start chatting with this provider');
        setShowBookingModal(true);
      }
    } catch (error) {
      toast.error('Failed to start chat');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-secondary-900 mb-4">Provider not found</h1>
        <Link href="/providers" className="btn btn-primary">
          Browse Providers
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <button onClick={() => router.back()} className="mr-4 p-2 hover:bg-secondary-100 rounded-lg">
              <ArrowLeft size={24} />
            </button>
            <Link href="/" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Provider Header Card */}
            <div className="card p-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  {provider.user?.avatar ? (
                    <img src={provider.user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User size={40} className="text-primary-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-bold">
                      {provider.user?.firstName} {provider.user?.lastName}
                    </h1>
                    {provider.isVerified && (
                      <span className="flex items-center gap-1 text-green-600 text-sm">
                        <CheckCircle size={16} />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-lg text-secondary-600">{provider.businessName}</p>
                  
                  <div className="flex flex-wrap items-center gap-4 mt-3">
                    <div className="flex items-center gap-1">
                      <Star className="text-yellow-500" size={18} fill="currentColor" />
                      <span className="font-bold">{provider.averageRating?.toFixed(1) || '0.0'}</span>
                      <span className="text-secondary-500">({provider.totalReviews || 0} reviews)</span>
                    </div>
                    <div className="flex items-center gap-1 text-secondary-600">
                      <MapPin size={18} />
                      <span>{provider.user?.city}, {provider.user?.state}</span>
                    </div>
                    <div className="flex items-center gap-1 text-secondary-600">
                      <Briefcase size={18} />
                      <span>{provider.experience || 0} years experience</span>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button 
                      onClick={() => setShowBookingModal(true)}
                      className="btn btn-primary flex items-center gap-2"
                    >
                      <Calendar size={18} />
                      Book Now
                    </button>
                    <button 
                      onClick={handleStartChat}
                      className="btn btn-outline flex items-center gap-2"
                    >
                      <MessageCircle size={18} />
                      Chat
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* About */}
            {provider.bio && (
              <div className="card p-6">
                <h2 className="text-lg font-bold mb-3">About</h2>
                <p className="text-secondary-600">{provider.bio}</p>
              </div>
            )}

            {/* Services */}
            <div className="card p-6">
              <h2 className="text-lg font-bold mb-4">Services Offered</h2>
              <div className="space-y-3">
                {provider.services?.map((service: any) => (
                  <div key={service.id} className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg">
                    <div>
                      <h3 className="font-medium">{service.serviceType?.name || service.name}</h3>
                      <p className="text-sm text-secondary-600">{service.serviceType?.description || service.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary-600">₹{service.customVisitCharge || provider.visitCharge || 200}</div>
                      <div className="text-xs text-secondary-500">starting price</div>
                    </div>
                  </div>
                ))}
                {(!provider.services || provider.services.length === 0) && (
                  <p className="text-secondary-500 text-center py-4">No services listed yet</p>
                )}
              </div>
            </div>

            {/* Reviews */}
            <div className="card p-6">
              <h2 className="text-lg font-bold mb-4">Reviews</h2>
              {provider.reviewsReceived?.length > 0 ? (
                <div className="space-y-4">
                  {provider.reviewsReceived.slice(0, 5).map((review: any) => (
                    <div key={review.id} className="border-b border-secondary-100 pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-secondary-100 rounded-full flex items-center justify-center">
                          {review.customer?.avatar ? (
                            <img src={review.customer.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <User size={18} className="text-secondary-500" />
                          )}
                        </div>
                        <div>
                          <div className="font-medium">
                            {review.customer?.firstName} {review.customer?.lastName}
                          </div>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star 
                                key={i}
                                size={14} 
                                className={i < review.rating ? 'text-yellow-500' : 'text-secondary-200'}
                                fill={i < review.rating ? 'currentColor' : 'none'}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="ml-auto text-sm text-secondary-500">
                          {new Date(review.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                      <p className="text-secondary-600">{review.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-secondary-500 text-center py-4">No reviews yet</p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Book Card */}
            <div className="card p-6 sticky top-24">
              <h3 className="font-bold text-lg mb-4">Book this Provider</h3>
              
              <div className="space-y-4">
                <div className={`flex items-center gap-2 ${provider.isAvailable ? 'text-green-600' : 'text-red-500'}`}>
                  <Clock size={18} />
                  <span className="font-medium">
                    {provider.isAvailable ? 'Available Now' : 'Currently Unavailable'}
                  </span>
                </div>

                <div className="p-3 bg-secondary-50 rounded-lg">
                  <div className="text-sm text-secondary-500">Starting from</div>
                  <div className="text-2xl font-bold text-primary-600">
                    ₹{provider.visitCharge || 200}
                  </div>
                </div>

                <button 
                  onClick={() => setShowBookingModal(true)}
                  className="btn btn-primary w-full py-3"
                  disabled={!provider.isAvailable}
                >
                  {provider.isAvailable ? 'Book Now' : 'Unavailable'}
                </button>

                <div className="text-center text-sm text-secondary-500">
                  <Shield size={14} className="inline mr-1" />
                  Secure booking with KaamSetu
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Book {provider.user?.name}</h2>
                <button onClick={() => setShowBookingModal(false)} className="p-2 hover:bg-secondary-100 rounded-lg">
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmit(onBookingSubmit)} className="space-y-4">
                <div>
                  <label className="label">Select Service</label>
                  <select 
                    className="input mt-1 w-full"
                    {...register('serviceTypeId', { required: 'Please select a service' })}
                  >
                    <option value="">Choose a service</option>
                    {provider.services?.map((service: any) => (
                      <option key={service.serviceType?.id || service.id} value={service.serviceType?.id || service.serviceTypeId}>
                        {service.serviceType?.name || service.name} - ₹{service.customVisitCharge || provider.visitCharge || 200}
                      </option>
                    ))}
                  </select>
                  {errors.serviceTypeId && (
                    <p className="text-red-500 text-xs mt-1">{errors.serviceTypeId.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Date</label>
                  <input 
                    type="date"
                    className="input mt-1 w-full"
                    min={new Date().toISOString().split('T')[0]}
                    {...register('scheduledDate', { required: 'Please select a date' })}
                  />
                  {errors.scheduledDate && (
                    <p className="text-red-500 text-xs mt-1">{errors.scheduledDate.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Time Slot</label>
                  <select 
                    className="input mt-1 w-full"
                    {...register('timeSlot', { required: 'Please select a time slot' })}
                  >
                    <option value="">Choose a time slot</option>
                    {TIME_SLOTS.map(slot => (
                      <option 
                        key={slot.value} 
                        value={slot.value}
                        disabled={availableSlots.length > 0 && !availableSlots.includes(slot.value)}
                      >
                        {slot.label}
                      </option>
                    ))}
                  </select>
                  {errors.timeSlot && (
                    <p className="text-red-500 text-xs mt-1">{errors.timeSlot.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Problem Title</label>
                  <input 
                    type="text"
                    className="input mt-1 w-full"
                    placeholder="e.g., Leaking tap, AC not cooling"
                    {...register('problemTitle', { required: 'Please enter a title for your problem' })}
                  />
                  {errors.problemTitle && (
                    <p className="text-red-500 text-xs mt-1">{errors.problemTitle.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Problem Description</label>
                  <textarea 
                    className="input mt-1 w-full"
                    rows={3}
                    placeholder="Describe your issue in detail"
                    {...register('problemDescription', { required: 'Please describe the issue' })}
                  />
                  {errors.problemDescription && (
                    <p className="text-red-500 text-xs mt-1">{errors.problemDescription.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Service Address</label>
                  <textarea 
                    className="input mt-1 w-full"
                    rows={2}
                    placeholder="Enter complete address with landmarks"
                    {...register('serviceAddress', { required: 'Please enter your address' })}
                  />
                  {errors.serviceAddress && (
                    <p className="text-red-500 text-xs mt-1">{errors.serviceAddress.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">City</label>
                    <input 
                      type="text"
                      className="input mt-1 w-full"
                      placeholder="e.g., Mumbai"
                      {...register('serviceCity', { required: 'City is required' })}
                    />
                    {errors.serviceCity && (
                      <p className="text-red-500 text-xs mt-1">{errors.serviceCity.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label">Pincode</label>
                    <input 
                      type="text"
                      className="input mt-1 w-full"
                      placeholder="e.g., 400001"
                      {...register('servicePincode', { required: 'Pincode is required' })}
                    />
                    {errors.servicePincode && (
                      <p className="text-red-500 text-xs mt-1">{errors.servicePincode.message}</p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBooking}
                  className="btn btn-primary w-full py-3"
                >
                  {isBooking ? (
                    <>
                      <Loader2 className="animate-spin mr-2" size={18} />
                      Booking...
                    </>
                  ) : (
                    'Confirm Booking'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
