'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { 
  Search, MapPin, Star, Calendar, Clock, MessageCircle, 
  User, LogOut, Bell, Menu, X, ChevronRight, Loader2
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi, bookingApi } from '@/lib/api';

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

export default function CustomerDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, logout, _hasHydrated } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(user?.city || 'Mumbai');

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, _hasHydrated, router]);

  const { data: bookingsData, isLoading: bookingsLoading } = useQuery({
    queryKey: ['customerBookings'],
    queryFn: () => bookingApi.getMyBookings(),
    enabled: isAuthenticated,
  });

  const { data: servicesData } = useQuery({
    queryKey: ['serviceTypes'],
    queryFn: () => providerApi.getServiceTypes(),
    enabled: isAuthenticated,
  });

  const recentBookings = bookingsData?.data?.data?.slice(0, 3) || [];
  const serviceTypes = servicesData?.data?.data || [];

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (!isAuthenticated) {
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
            <Link href="/dashboard" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/dashboard" className="text-primary-600 font-medium">
                Dashboard
              </Link>
              <Link href="/providers" className="text-secondary-600 hover:text-primary-600">
                Find Providers
              </Link>
              <Link href="/bookings" className="text-secondary-600 hover:text-primary-600">
                My Bookings
              </Link>
              <Link href="/chats" className="text-secondary-600 hover:text-primary-600">
                Messages
              </Link>
            </nav>

            <div className="hidden md:flex items-center gap-4">
              <button className="relative p-2 text-secondary-600 hover:text-primary-600">
                <Bell size={20} />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <div className="relative group">
                <button className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <User size={18} className="text-primary-600" />
                  </div>
                  <span className="font-medium">{user?.firstName}</span>
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <Link href="/profile" className="block px-4 py-2 hover:bg-secondary-50">
                    Profile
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
              <Link href="/dashboard" className="block text-primary-600 font-medium">
                Dashboard
              </Link>
              <Link href="/providers" className="block text-secondary-600">
                Find Providers
              </Link>
              <Link href="/bookings" className="block text-secondary-600">
                My Bookings
              </Link>
              <Link href="/chats" className="block text-secondary-600">
                Messages
              </Link>
              <hr />
              <Link href="/profile" className="block text-secondary-600">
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-secondary-900">
            Welcome back, {user?.firstName}! 👋
          </h1>
          <p className="text-secondary-600">Find skilled workers for your home services</p>
        </div>

        {/* Search Section */}
        <div className="card p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" size={20} />
              <input
                type="text"
                placeholder="Search for services (e.g., plumber, electrician)"
                className="input pl-10 w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-4">
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" size={20} />
                <select 
                  className="input pl-10 pr-8 appearance-none cursor-pointer"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                >
                  <option value="Mumbai">Mumbai</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Chennai">Chennai</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Pune">Pune</option>
                  <option value="Kolkata">Kolkata</option>
                  <option value="Ahmedabad">Ahmedabad</option>
                </select>
              </div>
              <Link href={`/providers?search=${searchQuery}&city=${selectedCity}`} className="btn btn-primary">
                Search
              </Link>
            </div>
          </div>
        </div>

        {/* Services Grid */}
        <section className="mb-10">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-secondary-900">Browse Services</h2>
            <Link href="/providers" className="text-primary-600 hover:underline text-sm flex items-center gap-1">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {Object.entries(SERVICE_ICONS).map(([service, icon]) => (
              <Link
                key={service}
                href={`/providers?service=${service}`}
                className="card p-4 text-center hover:shadow-md transition-shadow group"
              >
                <span className="text-4xl mb-2 block group-hover:scale-110 transition-transform">
                  {icon}
                </span>
                <span className="text-sm font-medium text-secondary-700 capitalize">
                  {service.replace('_', ' ').toLowerCase()}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Bookings */}
        <section className="mb-10">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-secondary-900">Recent Bookings</h2>
            <Link href="/bookings" className="text-primary-600 hover:underline text-sm flex items-center gap-1">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          
          {bookingsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
            </div>
          ) : recentBookings.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-4">
              {recentBookings.map((booking: any) => (
                <Link key={booking.id} href={`/bookings/${booking.id}`} className="card p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-2xl mr-2">
                        {SERVICE_ICONS[booking.serviceType?.category] || '🔨'}
                      </span>
                      <span className="font-medium">{booking.serviceType?.name}</span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      booking.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                      booking.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                      booking.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                      booking.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                      'bg-secondary-100 text-secondary-700'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                  <div className="text-sm text-secondary-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <User size={14} />
                      <span>{booking.provider?.user?.name || 'Provider'}</span>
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
                    <span className="text-xs text-secondary-500">View Details →</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center">
              <div className="text-4xl mb-3">📅</div>
              <h3 className="font-medium text-secondary-900 mb-1">No bookings yet</h3>
              <p className="text-secondary-600 text-sm mb-4">
                Start by finding a skilled worker for your needs
              </p>
              <Link href="/providers" className="btn btn-primary">
                Find Providers
              </Link>
            </div>
          )}
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-primary-600">
              {bookingsData?.data?.data?.filter((b: any) => b.status === 'COMPLETED').length || 0}
            </div>
            <div className="text-sm text-secondary-600">Completed</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-yellow-600">
              {bookingsData?.data?.data?.filter((b: any) => b.status === 'PENDING').length || 0}
            </div>
            <div className="text-sm text-secondary-600">Pending</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">
              {bookingsData?.data?.data?.filter((b: any) => b.status === 'IN_PROGRESS').length || 0}
            </div>
            <div className="text-sm text-secondary-600">In Progress</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-green-600">
              ₹{bookingsData?.data?.data?.reduce((sum: number, b: any) => 
                b.status === 'COMPLETED' ? sum + (b.agreedPrice || b.estimatedPrice || 0) : sum, 0
              ) || 0}
            </div>
            <div className="text-sm text-secondary-600">Total Spent</div>
          </div>
        </section>
      </main>
    </div>
  );
}
