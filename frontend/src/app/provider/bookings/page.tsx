'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  Calendar, Clock, User, MapPin, Star, MessageCircle,
  ArrowLeft, Loader2, CheckCircle, XCircle, Play, Filter
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi } from '@/lib/api';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  ACCEPTED: 'bg-blue-100 text-blue-700 border-blue-200',
  ON_THE_WAY: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  WORK_STARTED: 'bg-purple-100 text-purple-700 border-purple-200',
  WORK_COMPLETED: 'bg-teal-100 text-teal-700 border-teal-200',
  COMPLETED: 'bg-green-100 text-green-700 border-green-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
  REJECTED: 'bg-gray-100 text-gray-700 border-gray-200',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'ON_THE_WAY', label: 'On The Way' },
  { value: 'WORK_STARTED', label: 'Work Started' },
  { value: 'COMPLETED', label: 'Completed' },
];

export default function ProviderBookingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['providerBookings', statusFilter],
    queryFn: () => providerApi.getBookings({ status: statusFilter || undefined }),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ bookingId, status }: { bookingId: string; status: string }) =>
      providerApi.updateBookingStatus(bookingId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['providerBookings'] });
      toast.success('Booking status updated');
    },
    onError: () => {
      toast.error('Failed to update status');
    },
  });

  const bookings = bookingsData?.data?.data || [];

  const getNextAction = (status: string) => {
    switch (status) {
      case 'PENDING':
        return { label: 'Accept', status: 'ACCEPTED', icon: CheckCircle };
      case 'ACCEPTED':
        return { label: 'On The Way', status: 'ON_THE_WAY', icon: Play };
      case 'ON_THE_WAY':
        return { label: 'Start Work', status: 'WORK_STARTED', icon: Play };
      case 'WORK_STARTED':
        return { label: 'Complete Work', status: 'WORK_COMPLETED', icon: CheckCircle };
      default:
        return null;
    }
  };

  if (!isAuthenticated || user?.role !== 'PROVIDER') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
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
            <h1 className="font-semibold text-lg">My Bookings</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {STATUS_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setStatusFilter(option.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                statusFilter === option.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
          </div>
        ) : bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking: any) => {
              const nextAction = getNextAction(booking.status);
              return (
                <div key={booking.id} className="card p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Service Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{booking.serviceType?.name}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[booking.status]}`}>
                          {booking.status.replace('_', ' ')}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-2 text-sm text-secondary-600">
                        <div className="flex items-center gap-2">
                          <User size={16} />
                          <span>{booking.customer?.name}</span>
                          <span className="text-secondary-400">•</span>
                          <span>{booking.customer?.phone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar size={16} />
                          <span>
                            {new Date(booking.scheduledDate).toLocaleDateString('en-IN', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short'
                            })}
                          </span>
                          <Clock size={16} className="ml-2" />
                          <span>{booking.timeSlot?.replace('SLOT_', '').replace('_', '-')}</span>
                        </div>
                        <div className="flex items-center gap-2 md:col-span-2">
                          <MapPin size={16} />
                          <span className="truncate">{booking.address}</span>
                        </div>
                      </div>

                      {booking.description && (
                        <p className="text-sm text-secondary-500 mt-2 line-clamp-2">
                          {booking.description}
                        </p>
                      )}
                    </div>

                    {/* Price & Actions */}
                    <div className="flex lg:flex-col items-center lg:items-end gap-4">
                      <div className="text-right">
                        <div className="text-xl font-bold text-primary-600">
                          ₹{booking.agreedPrice || booking.estimatedPrice}
                        </div>
                        <div className="text-xs text-secondary-500">
                          {booking.payment?.status === 'COMPLETED' ? 'Paid' : 
                           booking.payment?.status === 'ESCROW' ? 'In Escrow' : 'Pending'}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {nextAction && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ 
                              bookingId: booking.id, 
                              status: nextAction.status 
                            })}
                            disabled={updateStatusMutation.isPending}
                            className="btn btn-primary btn-sm flex items-center gap-1"
                          >
                            <nextAction.icon size={16} />
                            {nextAction.label}
                          </button>
                        )}
                        
                        {booking.status === 'PENDING' && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ 
                              bookingId: booking.id, 
                              status: 'CANCELLED' 
                            })}
                            disabled={updateStatusMutation.isPending}
                            className="btn btn-outline btn-sm text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <XCircle size={16} />
                          </button>
                        )}

                        <Link
                          href={`/chats?booking=${booking.id}`}
                          className="btn btn-outline btn-sm flex items-center gap-1"
                        >
                          <MessageCircle size={16} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">📅</div>
            <h3 className="text-xl font-medium text-secondary-900 mb-2">No bookings found</h3>
            <p className="text-secondary-500">
              {statusFilter 
                ? `You don't have any ${statusFilter.toLowerCase()} bookings.`
                : 'New booking requests will appear here.'}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
