'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, Briefcase, Calendar, IndianRupee, CheckCircle, XCircle,
  AlertTriangle, TrendingUp, Shield, Search, Filter, Loader2,
  Eye, Clock, Star
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { adminApi } from '@/lib/api';

export default function AdminDashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, logout, _hasHydrated } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [providerFilter, setProviderFilter] = useState('pending');

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'ADMIN') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['adminAnalytics'],
    queryFn: () => adminApi.getAnalytics(),
    enabled: isAuthenticated && user?.role === 'ADMIN',
  });

  const { data: providersData, isLoading: providersLoading } = useQuery({
    queryKey: ['adminProviders', providerFilter],
    queryFn: () => adminApi.getProviders({ verified: providerFilter === 'verified', pending: providerFilter === 'pending' }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'providers',
  });

  const { data: disputesData, isLoading: disputesLoading } = useQuery({
    queryKey: ['adminDisputes'],
    queryFn: () => adminApi.getDisputes({ status: 'OPEN' }),
    enabled: isAuthenticated && user?.role === 'ADMIN',
  });

  const verifyProviderMutation = useMutation({
    mutationFn: ({ providerId, approved }: { providerId: string; approved: boolean }) =>
      adminApi.verifyProvider(providerId, { approved }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminProviders'] });
      queryClient.invalidateQueries({ queryKey: ['adminAnalytics'] });
      toast.success('Provider status updated');
    },
    onError: () => {
      toast.error('Failed to update provider status');
    },
  });

  const analytics = analyticsData?.data?.data;
  const providers = providersData?.data?.data?.providers || [];
  const disputes = disputesData?.data?.data || [];

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (!isAuthenticated || user?.role !== 'ADMIN') {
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
            <Link href="/admin" className="text-2xl font-bold text-primary-600">
              KaamSetu Admin
            </Link>
            <div className="flex items-center gap-4">
              <span className="text-secondary-600">{user?.firstName} {user?.lastName}</span>
              <button onClick={handleLogout} className="text-red-600 hover:underline text-sm">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Navigation Tabs */}
        <div className="flex gap-4 mb-8 border-b border-secondary-200">
          {['overview', 'providers', 'disputes', 'bookings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 px-2 font-medium capitalize transition-colors ${
                activeTab === tab 
                  ? 'text-primary-600 border-b-2 border-primary-600' 
                  : 'text-secondary-500 hover:text-secondary-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="card p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="text-blue-600" size={24} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics?.totalUsers || 0}</div>
                    <div className="text-sm text-secondary-600">Total Users</div>
                  </div>
                </div>
              </div>
              <div className="card p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Briefcase className="text-green-600" size={24} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics?.totalProviders || 0}</div>
                    <div className="text-sm text-secondary-600">Providers</div>
                  </div>
                </div>
              </div>
              <div className="card p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Calendar className="text-purple-600" size={24} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{analytics?.totalBookings || 0}</div>
                    <div className="text-sm text-secondary-600">Bookings</div>
                  </div>
                </div>
              </div>
              <div className="card p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <IndianRupee className="text-yellow-600" size={24} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">₹{(analytics?.totalRevenue || 0).toLocaleString()}</div>
                    <div className="text-sm text-secondary-600">Revenue</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats Row */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="card p-4 border-l-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-secondary-600">Pending Verifications</div>
                    <div className="text-2xl font-bold">{analytics?.pendingVerifications || 0}</div>
                  </div>
                  <Clock className="text-yellow-500" size={24} />
                </div>
              </div>
              <div className="card p-4 border-l-4 border-red-500">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-secondary-600">Open Disputes</div>
                    <div className="text-2xl font-bold">{disputes.length}</div>
                  </div>
                  <AlertTriangle className="text-red-500" size={24} />
                </div>
              </div>
              <div className="card p-4 border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-secondary-600">Today&apos;s Bookings</div>
                    <div className="text-2xl font-bold">{analytics?.todayBookings || 0}</div>
                  </div>
                  <TrendingUp className="text-green-500" size={24} />
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Pending Verifications */}
              <div className="card p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Shield size={20} className="text-primary-600" />
                  Pending Provider Verifications
                </h3>
                {analytics?.recentPendingProviders?.length > 0 ? (
                  <div className="space-y-3">
                    {analytics.recentPendingProviders.slice(0, 5).map((provider: any) => (
                      <div key={provider.id} className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg">
                        <div>
                          <div className="font-medium">{provider.user?.name}</div>
                          <div className="text-sm text-secondary-500">{provider.businessName}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => verifyProviderMutation.mutate({ providerId: provider.id, approved: true })}
                            disabled={verifyProviderMutation.isPending}
                            className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"
                          >
                            <CheckCircle size={18} />
                          </button>
                          <button
                            onClick={() => verifyProviderMutation.mutate({ providerId: provider.id, approved: false })}
                            disabled={verifyProviderMutation.isPending}
                            className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                          >
                            <XCircle size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-secondary-500 text-center py-4">No pending verifications</p>
                )}
              </div>

              {/* Open Disputes */}
              <div className="card p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <AlertTriangle size={20} className="text-red-500" />
                  Open Disputes
                </h3>
                {disputes.length > 0 ? (
                  <div className="space-y-3">
                    {disputes.slice(0, 5).map((dispute: any) => (
                      <Link 
                        key={dispute.id} 
                        href={`/admin/disputes/${dispute.id}`}
                        className="block p-3 bg-secondary-50 rounded-lg hover:bg-secondary-100"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">Booking #{dispute.bookingId?.slice(0, 8)}</div>
                            <div className="text-sm text-secondary-500">{dispute.reason}</div>
                          </div>
                          <Eye size={18} className="text-secondary-400" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-secondary-500 text-center py-4">No open disputes</p>
                )}
              </div>
            </div>
          </>
        )}

        {/* Providers Tab */}
        {activeTab === 'providers' && (
          <>
            <div className="flex gap-4 mb-6">
              {['pending', 'verified', 'all'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setProviderFilter(filter)}
                  className={`px-4 py-2 rounded-lg font-medium capitalize ${
                    providerFilter === filter 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-white text-secondary-600 hover:bg-secondary-100'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {providersLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
              </div>
            ) : providers.length > 0 ? (
              <div className="card overflow-hidden">
                <table className="w-full">
                  <thead className="bg-secondary-50">
                    <tr>
                      <th className="text-left p-4 font-medium">Provider</th>
                      <th className="text-left p-4 font-medium">Business</th>
                      <th className="text-left p-4 font-medium">Services</th>
                      <th className="text-left p-4 font-medium">Rating</th>
                      <th className="text-left p-4 font-medium">Status</th>
                      <th className="text-left p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.map((provider: any) => (
                      <tr key={provider.id} className="border-t">
                        <td className="p-4">
                          <div className="font-medium">{provider.user?.name}</div>
                          <div className="text-sm text-secondary-500">{provider.user?.phone}</div>
                        </td>
                        <td className="p-4">{provider.businessName || '-'}</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {provider.services?.slice(0, 2).map((s: any) => (
                              <span key={s.id} className="text-xs bg-secondary-100 px-2 py-0.5 rounded">
                                {s.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            <Star size={14} className="text-yellow-500" fill="currentColor" />
                            <span>{provider.rating?.toFixed(1) || '0.0'}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            provider.isVerified 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {provider.isVerified ? 'Verified' : 'Pending'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <Link 
                              href={`/admin/providers/${provider.id}`}
                              className="p-2 hover:bg-secondary-100 rounded-lg"
                            >
                              <Eye size={18} className="text-secondary-600" />
                            </Link>
                            {!provider.isVerified && (
                              <>
                                <button
                                  onClick={() => verifyProviderMutation.mutate({ providerId: provider.id, approved: true })}
                                  className="p-2 hover:bg-green-100 rounded-lg text-green-600"
                                >
                                  <CheckCircle size={18} />
                                </button>
                                <button
                                  onClick={() => verifyProviderMutation.mutate({ providerId: provider.id, approved: false })}
                                  className="p-2 hover:bg-red-100 rounded-lg text-red-600"
                                >
                                  <XCircle size={18} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="card p-12 text-center">
                <p className="text-secondary-500">No providers found</p>
              </div>
            )}
          </>
        )}

        {/* Disputes Tab */}
        {activeTab === 'disputes' && (
          <>
            {disputesLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
              </div>
            ) : disputes.length > 0 ? (
              <div className="space-y-4">
                {disputes.map((dispute: any) => (
                  <div key={dispute.id} className="card p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-lg mb-1">Dispute #{dispute.id.slice(0, 8)}</h3>
                        <p className="text-secondary-600 mb-2">{dispute.reason}</p>
                        <div className="flex gap-4 text-sm text-secondary-500">
                          <span>Customer: {dispute.booking?.customer?.name}</span>
                          <span>Provider: {dispute.booking?.provider?.user?.name}</span>
                        </div>
                      </div>
                      <Link 
                        href={`/admin/disputes/${dispute.id}`}
                        className="btn btn-primary"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card p-12 text-center">
                <div className="text-5xl mb-4">✅</div>
                <h3 className="text-xl font-medium text-secondary-900 mb-2">No open disputes</h3>
                <p className="text-secondary-500">All disputes have been resolved</p>
              </div>
            )}
          </>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="text-xl font-medium text-secondary-900 mb-2">Bookings Management</h3>
            <p className="text-secondary-500">View and manage all platform bookings</p>
            <p className="text-sm text-secondary-400 mt-4">(Feature coming soon)</p>
          </div>
        )}
      </div>
    </div>
  );
}
