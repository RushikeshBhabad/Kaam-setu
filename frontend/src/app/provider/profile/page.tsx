'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, User, Phone, Mail, MapPin, Briefcase, Star,
  Save, Loader2, Upload, CheckCircle, Clock, Edit, Camera
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi, authApi } from '@/lib/api';

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  city: string;
  state: string;
  address: string;
}

interface ProviderForm {
  businessName: string;
  bio: string;
  experience: number;
  visitCharge: number;
  serviceRadius: number;
}

export default function ProviderProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, updateUser, _hasHydrated } = useAuthStore();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingBusiness, setIsEditingBusiness] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register: registerProfile, handleSubmit: handleProfileSubmit, reset: resetProfile, formState: { errors: profileErrors } } = useForm<ProfileForm>();
  const { register: registerProvider, handleSubmit: handleProviderSubmit, reset: resetProvider, formState: { errors: providerErrors } } = useForm<ProviderForm>();

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['providerDashboard'],
    queryFn: () => providerApi.getDashboard(),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const dashboard = dashboardData?.data?.data;

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  useEffect(() => {
    if (user) {
      resetProfile({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        city: user.city || '',
        state: user.state || '',
        address: user.address || '',
      });
    }
  }, [user, resetProfile]);

  useEffect(() => {
    if (dashboard?.provider) {
      resetProvider({
        businessName: dashboard.provider.businessName || '',
        bio: dashboard.provider.bio || '',
        experience: dashboard.provider.experience || 0,
        visitCharge: dashboard.provider.visitCharge || 0,
        serviceRadius: dashboard.provider.serviceRadius || 5,
      });
    }
  }, [dashboard, resetProvider]);

  const onProfileSubmit = async (data: ProfileForm) => {
    setIsLoading(true);
    try {
      const response = await authApi.updateProfile(data);
      if (response.data.success) {
        updateUser(response.data.data);
        toast.success('Profile updated successfully');
        setIsEditingProfile(false);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const onProviderSubmit = async (data: ProviderForm) => {
    setIsLoading(true);
    try {
      const response = await providerApi.updateProfile(data);
      if (response.data.success) {
        queryClient.invalidateQueries({ queryKey: ['providerDashboard'] });
        toast.success('Business profile updated successfully');
        setIsEditingBusiness(false);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update business profile');
    } finally {
      setIsLoading(false);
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
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <Link href="/provider/dashboard" className="mr-4 text-secondary-600 hover:text-secondary-900">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="text-xl font-semibold">My Profile</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Profile Header Card */}
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center">
                {user?.avatar ? (
                  <img src={user.avatar} alt={`${user.firstName} ${user.lastName}`} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User size={40} className="text-primary-600" />
                )}
              </div>
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center hover:bg-primary-700">
                <Camera size={16} />
              </button>
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{user?.firstName} {user?.lastName}</h2>
              <p className="text-secondary-500">{dashboard?.provider?.businessName || 'Service Provider'}</p>
              <div className="flex items-center gap-4 mt-2">
                <div className="flex items-center gap-1">
                  <Star className="text-yellow-500 fill-yellow-500" size={16} />
                  <span className="font-medium">{dashboard?.provider?.averageRating?.toFixed(1) || '0.0'}</span>
                  <span className="text-secondary-500 text-sm">({dashboard?.provider?.totalReviews || 0} reviews)</span>
                </div>
                {dashboard?.provider?.verificationStatus === 'VERIFIED' ? (
                  <span className="flex items-center gap-1 text-green-600 text-sm">
                    <CheckCircle size={14} />
                    Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-yellow-600 text-sm">
                    <Clock size={14} />
                    Pending Verification
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Personal Information</h3>
            <button
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              <Edit size={16} />
              {isEditingProfile ? 'Cancel' : 'Edit'}
            </button>
          </div>

          <form onSubmit={handleProfileSubmit(onProfileSubmit)}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">First Name</label>
                <input
                  type="text"
                  className="input mt-1 w-full"
                  disabled={!isEditingProfile}
                  {...registerProfile('firstName', { required: 'First name is required' })}
                />
                {profileErrors.firstName && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.firstName.message}</p>
                )}
              </div>

              <div>
                <label className="label">Last Name</label>
                <input
                  type="text"
                  className="input mt-1 w-full"
                  disabled={!isEditingProfile}
                  {...registerProfile('lastName', { required: 'Last name is required' })}
                />
                {profileErrors.lastName && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.lastName.message}</p>
                )}
              </div>

              <div>
                <label className="label flex items-center gap-2">
                  <Phone size={14} />
                  Phone Number
                </label>
                <input
                  type="tel"
                  className="input mt-1 w-full bg-secondary-50"
                  value={user?.phone || ''}
                  disabled
                />
                <p className="text-xs text-secondary-500 mt-1">Phone number cannot be changed</p>
              </div>

              <div>
                <label className="label flex items-center gap-2">
                  <Mail size={14} />
                  Email Address
                </label>
                <input
                  type="email"
                  className="input mt-1 w-full"
                  disabled={!isEditingProfile}
                  {...registerProfile('email')}
                />
              </div>

              <div>
                <label className="label flex items-center gap-2">
                  <MapPin size={14} />
                  City
                </label>
                <input
                  type="text"
                  className="input mt-1 w-full"
                  disabled={!isEditingProfile}
                  {...registerProfile('city', { required: 'City is required' })}
                />
              </div>

              <div>
                <label className="label">State</label>
                <input
                  type="text"
                  className="input mt-1 w-full"
                  disabled={!isEditingProfile}
                  {...registerProfile('state', { required: 'State is required' })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Full Address</label>
                <textarea
                  className="input mt-1 w-full"
                  rows={2}
                  disabled={!isEditingProfile}
                  {...registerProfile('address')}
                />
              </div>
            </div>

            {isEditingProfile && (
              <div className="flex justify-end mt-4">
                <button
                  type="submit"
                  className="btn btn-primary flex items-center gap-2"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Business Information */}
        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Briefcase size={20} />
              Business Information
            </h3>
            <button
              onClick={() => setIsEditingBusiness(!isEditingBusiness)}
              className="text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              <Edit size={16} />
              {isEditingBusiness ? 'Cancel' : 'Edit'}
            </button>
          </div>

          <form onSubmit={handleProviderSubmit(onProviderSubmit)}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="label">Business Name</label>
                <input
                  type="text"
                  className="input mt-1 w-full"
                  disabled={!isEditingBusiness}
                  {...registerProvider('businessName', { required: 'Business name is required' })}
                />
                {providerErrors.businessName && (
                  <p className="text-red-500 text-xs mt-1">{providerErrors.businessName.message}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="label">Bio / Description</label>
                <textarea
                  className="input mt-1 w-full"
                  rows={3}
                  disabled={!isEditingBusiness}
                  placeholder="Tell customers about your experience and services..."
                  {...registerProvider('bio')}
                />
              </div>

              <div>
                <label className="label">Years of Experience</label>
                <input
                  type="number"
                  className="input mt-1 w-full"
                  disabled={!isEditingBusiness}
                  min={0}
                  {...registerProvider('experience', { 
                    required: 'Experience is required',
                    min: { value: 0, message: 'Experience cannot be negative' }
                  })}
                />
                {providerErrors.experience && (
                  <p className="text-red-500 text-xs mt-1">{providerErrors.experience.message}</p>
                )}
              </div>

              <div>
                <label className="label">Visit Charge (₹)</label>
                <input
                  type="number"
                  className="input mt-1 w-full"
                  disabled={!isEditingBusiness}
                  min={0}
                  {...registerProvider('visitCharge', { 
                    required: 'Visit charge is required',
                    min: { value: 0, message: 'Visit charge cannot be negative' }
                  })}
                />
                {providerErrors.visitCharge && (
                  <p className="text-red-500 text-xs mt-1">{providerErrors.visitCharge.message}</p>
                )}
              </div>

              <div>
                <label className="label">Service Radius (km)</label>
                <input
                  type="number"
                  className="input mt-1 w-full"
                  disabled={!isEditingBusiness}
                  min={1}
                  max={50}
                  {...registerProvider('serviceRadius', { 
                    required: 'Service radius is required',
                    min: { value: 1, message: 'Minimum 1 km' },
                    max: { value: 50, message: 'Maximum 50 km' }
                  })}
                />
                {providerErrors.serviceRadius && (
                  <p className="text-red-500 text-xs mt-1">{providerErrors.serviceRadius.message}</p>
                )}
              </div>
            </div>

            {isEditingBusiness && (
              <div className="flex justify-end mt-4">
                <button
                  type="submit"
                  className="btn btn-primary flex items-center gap-2"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Stats */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-secondary-50 rounded-lg">
              <div className="text-2xl font-bold text-primary-600">{dashboard?.stats?.completedBookings || 0}</div>
              <div className="text-sm text-secondary-600">Jobs Completed</div>
            </div>
            <div className="text-center p-4 bg-secondary-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">₹{dashboard?.stats?.totalEarnings?.toLocaleString() || 0}</div>
              <div className="text-sm text-secondary-600">Total Earnings</div>
            </div>
            <div className="text-center p-4 bg-secondary-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{dashboard?.provider?.averageRating?.toFixed(1) || '0.0'}</div>
              <div className="text-sm text-secondary-600">Avg Rating</div>
            </div>
            <div className="text-center p-4 bg-secondary-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{dashboard?.provider?.totalReviews || 0}</div>
              <div className="text-sm text-secondary-600">Total Reviews</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
