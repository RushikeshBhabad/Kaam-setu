'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { 
  Calendar, Clock, User, MapPin, Star, Filter, ChevronDown,
  Loader2, ArrowLeft, MessageCircle, XCircle, CheckCircle
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { bookingApi } from '@/lib/api';

const SERVICE_ICONS: Record<string, string> = {
  PLUMBER: '🔧',
  ELECTRICIAN: '⚡',
  CARPENTER: '🪚',
  PAINTER: '🎨',
  APPLIANCE_REPAIR: '📺',
  AC_TECHNICIAN: '❄️',
  RO_TECHNICIAN: '💧',
  INTERNET_CABLE_TECHNICIAN: '📡',
  CCTV_TECHNICIAN: '�',
  INVERTER_UPS_TECHNICIAN: '�',
};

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
  { value: '', label: 'All Bookings' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'ON_THE_WAY', label: 'On The Way' },
  { value: 'WORK_STARTED', label: 'Work Started' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function BookingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, _hasHydrated, router]);

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['customerBookings', statusFilter, sortBy],
    queryFn: () => bookingApi.getMyBookings({ status: statusFilter || undefined, sortBy }),
    enabled: isAuthenticated,
  });

  const bookings = bookingsData?.data?.data || [];

  if (!_hasHydrated || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <button onClick={() => router.back()} className="mr-4 p-2 hover:bg-secondary-100 rounded-lg">
              <ArrowLeft size={24} />
            </button>
            <Link href="/" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>
            <nav className="ml-auto hidden md:flex items-center gap-6">
              <Link href="/dashboard" className="text-secondary-600 hover:text-primary-600">Dashboard</Link>
              <Link href="/providers" className="text-secondary-600 hover:text-primary-600">Find Providers</Link>
              <Link href="/bookings" className="text-primary-600 font-medium">My Bookings</Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold text-secondary-900">My Bookings</h1>
          
          <div className="flex gap-3">
            <select
              className="input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <select
              className="input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
          </div>
        ) : bookings.length > 0 ? (
          <div className="space-y-4">
            {bookings.map((booking: any) => (
              <Link 
                key={booking.id} 
                href={`/bookings/${booking.id}`}
                className="card p-5 block hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  {/* Service Icon and Name */}
                  <div className="flex items-center gap-4 flex-1">
                    <span className="text-3xl">
                      {SERVICE_ICONS[booking.serviceType?.category] || '🔨'}
                    </span>
                    <div>
                      <h3 className="font-semibold text-lg">{booking.serviceType?.name}</h3>
                      <div className="flex items-center gap-2 text-sm text-secondary-600 mt-1">
                        <User size={14} />
                        <span>{booking.provider?.user?.name}</span>
                        {booking.provider?.isVerified && (
                          <CheckCircle size={14} className="text-green-500" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Date and Time */}
                  <div className="flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-2 text-secondary-600">
                      <Calendar size={16} />
                      <span>{new Date(booking.scheduledDate).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}</span>
                    </div>
                    <div className="flex items-center gap-2 text-secondary-600">
                      <Clock size={16} />
                      <span>{booking.timeSlot?.replace('_', ' - ').replace('SLOT_', '')}</span>
                    </div>
                  </div>

                  {/* Status and Price */}
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${STATUS_COLORS[booking.status]}`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                    <div className="text-right">
                      <div className="font-bold text-primary-600 text-lg">
                        ₹{booking.agreedPrice || booking.estimatedPrice}
                      </div>
                      {booking.agreedPrice && booking.agreedPrice !== booking.estimatedPrice && (
                        <div className="text-xs text-secondary-500 line-through">
                          ₹{booking.estimatedPrice}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional Details */}
                <div className="mt-4 pt-4 border-t flex flex-wrap items-center gap-4 text-sm text-secondary-600">
                  <div className="flex items-center gap-1">
                    <MapPin size={14} />
                    <span className="truncate max-w-xs">{booking.address}</span>
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {booking.status === 'COMPLETED' && !booking.review && (
                      <span className="text-primary-600 font-medium">Leave a review →</span>
                    )}
                    {['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'WORK_STARTED'].includes(booking.status) && (
                      <span className="flex items-center gap-1">
                        <MessageCircle size={14} />
                        Chat with provider
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">📅</div>
            <h3 className="text-xl font-medium text-secondary-900 mb-2">No bookings found</h3>
            <p className="text-secondary-600 mb-6">
              {statusFilter 
                ? `You don't have any ${statusFilter.toLowerCase()} bookings.`
                : 'Start by booking a service from our skilled providers.'}
            </p>
            <Link href="/providers" className="btn btn-primary">
              Find Providers
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
