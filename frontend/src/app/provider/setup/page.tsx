'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Loader2, Check, Wrench, Zap, Wind, Droplets, Hammer, Paintbrush, Wifi, Camera, Battery, Settings } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi } from '@/lib/api';

// Static list of service categories with icons
const SERVICE_CATEGORIES = [
  { id: 'PLUMBER', name: 'Plumber', icon: Wrench, description: 'Water pipes, taps, toilets, geysers' },
  { id: 'ELECTRICIAN', name: 'Electrician', icon: Zap, description: 'Wiring, switches, lights, fans' },
  { id: 'AC_TECHNICIAN', name: 'AC Technician', icon: Wind, description: 'AC repair, installation, servicing' },
  { id: 'RO_TECHNICIAN', name: 'RO Technician', icon: Droplets, description: 'Water purifier repair, servicing' },
  { id: 'APPLIANCE_REPAIR', name: 'Appliance Repair', icon: Settings, description: 'Washing machine, refrigerator, microwave' },
  { id: 'CARPENTER', name: 'Carpenter', icon: Hammer, description: 'Furniture repair, wood work' },
  { id: 'PAINTER', name: 'Painter', icon: Paintbrush, description: 'Wall painting, waterproofing' },
  { id: 'INTERNET_CABLE_TECHNICIAN', name: 'Internet/Cable', icon: Wifi, description: 'Router setup, cable connections' },
  { id: 'CCTV_TECHNICIAN', name: 'CCTV Technician', icon: Camera, description: 'Security camera installation' },
  { id: 'INVERTER_UPS_TECHNICIAN', name: 'Inverter/UPS', icon: Battery, description: 'Battery repair, installation' },
];

export default function ProviderSetupPage() {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [businessName, setBusinessName] = useState('');
  const [experience, setExperience] = useState('0');
  const [visitCharge, setVisitCharge] = useState('200');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleSubmit = async () => {
    if (selectedCategories.length === 0) {
      toast.error('Please select at least one service category');
      return;
    }

    if (!businessName.trim()) {
      toast.error('Please enter your business name');
      return;
    }

    setIsLoading(true);
    try {
      // Update provider profile with selected services
      const response = await providerApi.updateProfile({
        businessName: businessName.trim(),
        experience: parseInt(experience, 10),
        visitCharge: parseInt(visitCharge, 10),
        serviceCategories: selectedCategories,
      });

      if (response.data.success) {
        // Mark profile as complete
        await providerApi.completeSetup();
        toast.success('Profile setup complete!');
        router.push('/provider/dashboard');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to complete setup');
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
    <div className="min-h-screen bg-secondary-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-secondary-900">Welcome to KaamSetu!</h1>
          <p className="mt-2 text-secondary-600">
            Let&apos;s set up your provider profile. Select the services you offer.
          </p>
        </div>

        {/* Business Info */}
        <div className="card p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Business Information</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="label">Business Name *</label>
              <input
                type="text"
                className="input mt-1 w-full"
                placeholder="e.g., Sharma Plumbing Services"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Years of Experience</label>
              <select
                className="input mt-1 w-full"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30].map(year => (
                  <option key={year} value={year}>
                    {year === 0 ? 'Less than 1 year' : `${year}+ years`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Visit Charge (₹)</label>
              <select
                className="input mt-1 w-full"
                value={visitCharge}
                onChange={(e) => setVisitCharge(e.target.value)}
              >
                {[100, 150, 200, 250, 300, 350, 400, 450, 500].map(charge => (
                  <option key={charge} value={charge}>₹{charge}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Service Categories */}
        <div className="card p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Select Your Services *</h2>
          <p className="text-sm text-secondary-500 mb-4">
            Choose the services you can provide. You can select multiple categories.
          </p>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICE_CATEGORIES.map((category) => {
              const Icon = category.icon;
              const isSelected = selectedCategories.includes(category.id);
              
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  className={`relative p-4 rounded-lg border-2 text-left transition-all ${
                    isSelected
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-secondary-200 hover:border-secondary-300 bg-white'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
                      <Check size={14} className="text-white" />
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-primary-100' : 'bg-secondary-100'}`}>
                      <Icon size={24} className={isSelected ? 'text-primary-600' : 'text-secondary-600'} />
                    </div>
                    <div>
                      <h3 className={`font-medium ${isSelected ? 'text-primary-700' : 'text-secondary-900'}`}>
                        {category.name}
                      </h3>
                      <p className="text-xs text-secondary-500 mt-1">{category.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedCategories.length > 0 && (
            <div className="mt-4 p-3 bg-primary-50 rounded-lg">
              <p className="text-sm text-primary-700">
                <strong>{selectedCategories.length}</strong> service{selectedCategories.length > 1 ? 's' : ''} selected
              </p>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-center">
          <button
            onClick={handleSubmit}
            disabled={isLoading || selectedCategories.length === 0 || !businessName.trim()}
            className="btn btn-primary px-12 py-3 text-lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={20} />
                Setting up...
              </>
            ) : (
              'Complete Setup & Continue'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
