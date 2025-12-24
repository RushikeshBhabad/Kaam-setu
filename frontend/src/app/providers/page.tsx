'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { 
  Search, MapPin, Star, Filter, X, ChevronDown, ChevronUp,
  User, Loader2, CheckCircle, Clock, IndianRupee
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi } from '@/lib/api';

const SERVICE_CATEGORIES = [
  { value: 'PLUMBER', label: 'Plumbing', icon: '🔧' },
  { value: 'ELECTRICIAN', label: 'Electrical', icon: '⚡' },
  { value: 'CARPENTER', label: 'Carpentry', icon: '🪚' },
  { value: 'PAINTER', label: 'Painting', icon: '🎨' },
  { value: 'APPLIANCE_REPAIR', label: 'Appliance Repair', icon: '📺' },
  { value: 'AC_TECHNICIAN', label: 'AC Repair', icon: '❄️' },
  { value: 'RO_TECHNICIAN', label: 'RO Technician', icon: '💧' },
  { value: 'INTERNET_CABLE_TECHNICIAN', label: 'Internet/Cable', icon: '📡' },
  { value: 'CCTV_TECHNICIAN', label: 'CCTV', icon: '�' },
  { value: 'INVERTER_UPS_TECHNICIAN', label: 'Inverter/UPS', icon: '�' },
];

const CITIES = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow'];

function ProvidersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') || '');
  const [selectedService, setSelectedService] = useState(searchParams.get('service') || '');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState('rating');
  const [page, setPage] = useState(1);

  const { data: providersData, isLoading, refetch } = useQuery({
    queryKey: ['providers', selectedCity, selectedService, searchQuery, minRating, sortBy, page],
    queryFn: () => providerApi.search({
      city: selectedCity || undefined,
      serviceCategory: selectedService || undefined,
      search: searchQuery || undefined,
      minRating: minRating || undefined,
      sortBy,
      page,
      limit: 12,
    }),
  });

  const providers = providersData?.data?.data || [];
  const totalPages = providersData?.data?.pagination?.totalPages || 1;

  useEffect(() => {
    refetch();
  }, [selectedCity, selectedService, searchQuery, minRating, sortBy, page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  const clearFilters = () => {
    setSelectedService('');
    setMinRating(0);
    setSortBy('rating');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              {isAuthenticated ? (
                <>
                  <Link href="/dashboard" className="text-secondary-600 hover:text-primary-600">Dashboard</Link>
                  <Link href="/providers" className="text-primary-600 font-medium">Find Providers</Link>
                  <Link href="/bookings" className="text-secondary-600 hover:text-primary-600">My Bookings</Link>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-secondary-600 hover:text-primary-600">Login</Link>
                  <Link href="/register" className="btn btn-primary">Get Started</Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Search Section */}
        <div className="card p-6 mb-6">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" size={20} />
              <input
                type="text"
                placeholder="Search for services or providers..."
                className="input pl-10 w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400" size={20} />
              <select 
                className="input pl-10 pr-8 appearance-none cursor-pointer"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                <option value="">All Cities</option>
                {CITIES.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Search</button>
            <button 
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="btn btn-outline flex items-center gap-2"
            >
              <Filter size={18} />
              Filters
              {showFilters ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
          </form>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-secondary-200">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="label">Service Type</label>
                  <select 
                    className="input mt-1"
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                  >
                    <option value="">All Services</option>
                    {SERVICE_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>
                        {cat.icon} {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Minimum Rating</label>
                  <select 
                    className="input mt-1"
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                  >
                    <option value={0}>Any Rating</option>
                    <option value={3}>3+ Stars</option>
                    <option value={4}>4+ Stars</option>
                    <option value={4.5}>4.5+ Stars</option>
                  </select>
                </div>
                <div>
                  <label className="label">Sort By</label>
                  <select 
                    className="input mt-1"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="rating">Highest Rated</option>
                    <option value="reviews">Most Reviews</option>
                    <option value="price_low">Price: Low to High</option>
                    <option value="price_high">Price: High to Low</option>
                  </select>
                </div>
                <button onClick={clearFilters} className="btn btn-outline text-sm">
                  Clear Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Service Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          <button
            onClick={() => setSelectedService('')}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              !selectedService 
                ? 'bg-primary-600 text-white' 
                : 'bg-white text-secondary-600 hover:bg-secondary-100'
            }`}
          >
            All Services
          </button>
          {SERVICE_CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setSelectedService(cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                selectedService === cat.value 
                  ? 'bg-primary-600 text-white' 
                  : 'bg-white text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              <span>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
          </div>
        ) : providers.length > 0 ? (
          <>
            <p className="text-secondary-600 mb-4">
              Showing {providers.length} providers in {selectedCity}
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {providers.map((provider: any) => (
                <Link key={provider.id} href={`/providers/${provider.id}`} className="card overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                        {provider.user?.avatar ? (
                          <img src={provider.user.avatar} alt={provider.user.name} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <User size={28} className="text-primary-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg truncate">{provider.user?.name}</h3>
                          {provider.isVerified && (
                            <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
                          )}
                        </div>
                        <p className="text-sm text-secondary-600 truncate">{provider.businessName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center gap-1 text-yellow-500">
                            <Star size={14} fill="currentColor" />
                            <span className="font-medium text-secondary-900">{provider.rating?.toFixed(1) || '0.0'}</span>
                          </div>
                          <span className="text-secondary-400">•</span>
                          <span className="text-sm text-secondary-600">{provider.totalReviews || 0} reviews</span>
                        </div>
                      </div>
                    </div>

                    {/* Services */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {provider.services?.slice(0, 3).map((service: any) => (
                        <span key={service.id} className="text-xs bg-secondary-100 text-secondary-700 px-2 py-1 rounded-full">
                          {service.name}
                        </span>
                      ))}
                      {provider.services?.length > 3 && (
                        <span className="text-xs text-secondary-500">+{provider.services.length - 3} more</span>
                      )}
                    </div>

                    {/* Price Range */}
                    {provider.services?.[0] && (
                      <div className="mt-4 flex items-center justify-between text-sm">
                        <span className="text-secondary-600">Starting from</span>
                        <span className="font-bold text-primary-600 flex items-center gap-1">
                          <IndianRupee size={14} />
                          {Math.min(...provider.services.map((s: any) => s.basePrice))}
                        </span>
                      </div>
                    )}

                    {/* Experience & Availability */}
                    <div className="mt-4 pt-4 border-t flex items-center justify-between text-sm">
                      <span className="text-secondary-600">
                        {provider.experienceYears} yrs experience
                      </span>
                      <span className={`flex items-center gap-1 ${provider.isAvailable ? 'text-green-600' : 'text-secondary-400'}`}>
                        <Clock size={14} />
                        {provider.isAvailable ? 'Available Now' : 'Unavailable'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-outline"
                >
                  Previous
                </button>
                <span className="flex items-center px-4 text-secondary-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-outline"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-medium text-secondary-900 mb-2">No providers found</h3>
            <p className="text-secondary-600 mb-4">
              Try adjusting your search or filters to find more providers.
            </p>
            <button onClick={clearFilters} className="btn btn-primary">
              Clear Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProvidersPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
      </div>
    }>
      <ProvidersContent />
    </Suspense>
  );
}
