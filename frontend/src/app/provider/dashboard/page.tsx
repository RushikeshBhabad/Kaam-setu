'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, Clock, IndianRupee, Star, Briefcase, User, LogOut, 
  Bell, Menu, X, CheckCircle, XCircle, MessageCircle, Wallet,
  ToggleLeft, ToggleRight, TrendingUp, Loader2, Settings, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { providerApi, paymentApi } from '@/lib/api';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  ON_THE_WAY: 'bg-indigo-100 text-indigo-700',
  WORK_STARTED: 'bg-purple-100 text-purple-700',
  WORK_COMPLETED: 'bg-teal-100 text-teal-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
  REJECTED: 'bg-gray-100 text-gray-700',
};

export default function ProviderDashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout, _hasHydrated } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['providerDashboard'],
    queryFn: () => providerApi.getDashboard(),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const { data: walletData } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => paymentApi.getWallet(),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (isAvailable: boolean) => providerApi.toggleStatus(isAvailable),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['providerDashboard'] });
      toast.success('Status updated!');
    },
    onError: () => {
      toast.error('Failed to update status');
    },
  });

  const updateBookingMutation = useMutation({
    mutationFn: ({ bookingId, status }: { bookingId: string; status: string }) =>
      providerApi.updateBookingStatus(bookingId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['providerDashboard'] });
      toast.success('Booking updated!');
    },
    onError: () => {
      toast.error('Failed to update booking');
    },
  });

  const dashboard = dashboardData?.data?.data;
  const wallet = walletData?.data?.data;
  const provider = dashboard?.provider;
  const pendingBookings = dashboard?.pendingBookings || [];
  const upcomingBookings = dashboard?.upcomingBookings || [];
  const stats = dashboard?.stats || {};

  const handleLogout = () => {
    logout();
    router.push('/');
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
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link href="/provider/dashboard" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/provider/dashboard" className="text-primary-600 font-medium">
                Dashboard
              </Link>
              <Link href="/provider/bookings" className="text-secondary-600 hover:text-primary-600">
                Bookings
              </Link>
              <Link href="/provider/availability" className="text-secondary-600 hover:text-primary-600">
                Availability
              </Link>
              <Link href="/provider/wallet" className="text-secondary-600 hover:text-primary-600">
                Wallet
              </Link>
              <Link href="/chats" className="text-secondary-600 hover:text-primary-600">
                Messages
              </Link>
            </nav>

            <div className="hidden md:flex items-center gap-4">
              {/* Availability Toggle */}
              <button 
                onClick={() => toggleStatusMutation.mutate(!provider?.isAvailable)}
                className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  provider?.isAvailable 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-red-100 text-red-700'
                }`}
                disabled={toggleStatusMutation.isPending}
              >
                {toggleStatusMutation.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : provider?.isAvailable ? (
                  <>
                    <ToggleRight size={18} />
                    Available
                  </>
                ) : (
                  <>
                    <ToggleLeft size={18} />
                    Unavailable
                  </>
                )}
              </button>

              <button className="relative p-2 text-secondary-600 hover:text-primary-600">
                <Bell size={20} />
                {pendingBookings.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                    {pendingBookings.length}
                  </span>
                )}
              </button>

              <div className="relative group">
                <button className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <User size={18} className="text-primary-600" />
                  </div>
                  <span className="font-medium">{user?.firstName}</span>
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <Link href="/provider/profile" className="block px-4 py-2 hover:bg-secondary-50">
                    Profile
                  </Link>
                  <Link href="/provider/settings" className="block px-4 py-2 hover:bg-secondary-50">
                    Settings
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 hover:bg-secondary-50 text-red-600"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile menu button */}
            <button 
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t">
            <nav className="container mx-auto px-4 py-4 space-y-3">
              <button 
                onClick={() => toggleStatusMutation.mutate(!provider?.isAvailable)}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg ${
                  provider?.isAvailable 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {provider?.isAvailable ? 'Available' : 'Unavailable'}
              </button>
              <Link href="/provider/dashboard" className="block text-primary-600 font-medium">
                Dashboard
              </Link>
              <Link href="/provider/bookings" className="block text-secondary-600">
                Bookings
              </Link>
              <Link href="/provider/availability" className="block text-secondary-600">
                Availability
              </Link>
              <Link href="/provider/wallet" className="block text-secondary-600">
                Wallet
              </Link>
              <Link href="/chats" className="block text-secondary-600">
                Messages
              </Link>
              <hr />
              <Link href="/provider/profile" className="block text-secondary-600">
                Profile
              </Link>
              <button onClick={handleLogout} className="text-red-600">
                Logout
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome + Stats */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-secondary-900 mb-4">
            Welcome, {user?.firstName}! 👋
          </h1>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="text-green-600" size={20} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats.completedBookings || 0}</div>
                  <div className="text-sm text-secondary-600">Completed</div>
                </div>
              </div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="text-yellow-600" size={20} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats.pendingBookings || 0}</div>
                  <div className="text-sm text-secondary-600">Pending</div>
                </div>
              </div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                  <Star className="text-primary-600" size={20} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{provider?.rating?.toFixed(1) || '0.0'}</div>
                  <div className="text-sm text-secondary-600">Rating</div>
                </div>
              </div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Wallet className="text-green-600" size={20} />
                </div>
                <div>
                  <div className="text-2xl font-bold">₹{wallet?.balance?.toLocaleString() || 0}</div>
                  <div className="text-sm text-secondary-600">Wallet</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* New Booking Requests */}
        {pendingBookings.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xl font-bold text-secondary-900 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              New Booking Requests
            </h2>
            <div className="space-y-4">
              {pendingBookings.map((booking: any) => (
                <div key={booking.id} className="card p-4 border-l-4 border-yellow-500">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium">{booking.serviceType?.name}</span>
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                          New Request
                        </span>
                      </div>
                      <div className="text-sm text-secondary-600 space-y-1">
                        <div className="flex items-center gap-2">
                          <User size={14} />
                          <span>{booking.customer?.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar size={14} />
                          <span>{new Date(booking.scheduledDate).toLocaleDateString('en-IN', {
                            weekday: 'short', day: 'numeric', month: 'short'
                          })}</span>
                          <Clock size={14} className="ml-2" />
                          <span>{booking.timeSlot?.replace('_', ' - ')}</span>
                        </div>
                      </div>
                      <p className="text-sm mt-2 text-secondary-700">{booking.description}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xl font-bold text-primary-600">
                          ₹{booking.estimatedPrice}
                        </div>
                        <div className="text-xs text-secondary-500">Estimated</div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateBookingMutation.mutate({ bookingId: booking.id, status: 'ACCEPTED' })}
                          disabled={updateBookingMutation.isPending}
                          className="btn btn-primary btn-sm flex items-center gap-1"
                        >
                          <CheckCircle size={16} />
                          Accept
                        </button>
                        <button
                          onClick={() => updateBookingMutation.mutate({ bookingId: booking.id, status: 'REJECTED' })}
                          disabled={updateBookingMutation.isPending}
                          className="btn btn-outline btn-sm flex items-center gap-1 text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <XCircle size={16} />
                          Decline
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Jobs */}
        <section className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-secondary-900">Upcoming Jobs</h2>
            <Link href="/provider/bookings" className="text-primary-600 hover:underline text-sm flex items-center gap-1">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
            </div>
          ) : upcomingBookings.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingBookings.slice(0, 6).map((booking: any) => (
                <Link key={booking.id} href={`/provider/bookings/${booking.id}`} className="card p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <span className="font-medium">{booking.serviceType?.name}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${STATUS_COLORS[booking.status]}`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-sm text-secondary-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <User size={14} />
                      <span>{booking.customer?.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar size={14} />
                      <span>{new Date(booking.scheduledDate).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} />
                      <span>{booking.timeSlot?.replace('_', ' - ')}</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t flex justify-between items-center">
                    <span className="font-bold text-primary-600">₹{booking.agreedPrice || booking.estimatedPrice}</span>
                    <span className="text-xs text-secondary-500 flex items-center gap-1">
                      <MessageCircle size={14} />
                      Chat
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center">
              <div className="text-4xl mb-3">📅</div>
              <h3 className="font-medium text-secondary-900 mb-1">No upcoming jobs</h3>
              <p className="text-secondary-600 text-sm">
                New booking requests will appear here when customers book your services.
              </p>
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section>
          <h2 className="text-xl font-bold text-secondary-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/provider/availability" className="card p-4 text-center hover:shadow-md transition-shadow">
              <Calendar className="mx-auto mb-2 text-primary-600" size={28} />
              <span className="text-sm font-medium">Set Availability</span>
            </Link>
            <Link href="/provider/wallet" className="card p-4 text-center hover:shadow-md transition-shadow">
              <Wallet className="mx-auto mb-2 text-green-600" size={28} />
              <span className="text-sm font-medium">View Wallet</span>
            </Link>
            <Link href="/provider/profile" className="card p-4 text-center hover:shadow-md transition-shadow">
              <Settings className="mx-auto mb-2 text-secondary-600" size={28} />
              <span className="text-sm font-medium">Edit Profile</span>
            </Link>
            <Link href="/chats" className="card p-4 text-center hover:shadow-md transition-shadow">
              <MessageCircle className="mx-auto mb-2 text-blue-600" size={28} />
              <span className="text-sm font-medium">Messages</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
