'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, Loader2, Calendar, Clock, Save, Check,
  Sun, Sunset, Moon
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { providerApi } from '@/lib/api';

type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

interface DayAvailability {
  date: string;
  slots: {
    timeSlot: TimeSlot;
    isAvailable: boolean;
  }[];
}

const TIME_SLOTS: { id: TimeSlot; name: string; time: string; icon: React.ElementType }[] = [
  { id: 'MORNING', name: 'Morning', time: '8 AM - 12 PM', icon: Sun },
  { id: 'AFTERNOON', name: 'Afternoon', time: '12 PM - 5 PM', icon: Sunset },
  { id: 'EVENING', name: 'Evening', time: '5 PM - 9 PM', icon: Moon },
];

// Get next 7 days
const getNextDays = (count: number) => {
  const days = [];
  const today = new Date();
  
  for (let i = 0; i < count; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    days.push({
      date: date.toISOString().split('T')[0],
      dayName: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: date.getDate(),
      month: date.toLocaleDateString('en-IN', { month: 'short' }),
      isToday: i === 0,
    });
  }
  
  return days;
};

export default function ProviderAvailabilityPage() {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [days] = useState(getNextDays(7));
  
  // Initialize availability state - all slots available by default
  const [availability, setAvailability] = useState<Record<string, Record<TimeSlot, boolean>>>(() => {
    const initial: Record<string, Record<TimeSlot, boolean>> = {};
    getNextDays(7).forEach(day => {
      initial[day.date] = {
        MORNING: true,
        AFTERNOON: true,
        EVENING: true,
      };
    });
    return initial;
  });

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  // Fetch existing availability
  useEffect(() => {
    const fetchAvailability = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        // Get provider ID first
        const dashboardRes = await providerApi.getDashboard();
        const providerId = dashboardRes.data?.data?.provider?.id;
        
        if (providerId) {
          const startDate = days[0].date;
          const endDate = days[days.length - 1].date;
          const res = await providerApi.getAvailability(providerId, startDate, endDate);
          
          if (res.data.success && res.data.data.length > 0) {
            const newAvailability = { ...availability };
            
            res.data.data.forEach((item: { date: string; timeSlot: TimeSlot; isAvailable: boolean }) => {
              const dateStr = new Date(item.date).toISOString().split('T')[0];
              if (newAvailability[dateStr]) {
                newAvailability[dateStr][item.timeSlot] = item.isAvailable;
              }
            });
            
            setAvailability(newAvailability);
          }
        }
      } catch (error) {
        console.error('Failed to fetch availability:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAvailability();
  }, [user]);

  const toggleSlot = (date: string, slot: TimeSlot) => {
    setAvailability(prev => ({
      ...prev,
      [date]: {
        ...prev[date],
        [slot]: !prev[date][slot],
      },
    }));
  };

  const toggleDay = (date: string) => {
    const currentSlots = availability[date];
    const allAvailable = Object.values(currentSlots).every(v => v);
    
    setAvailability(prev => ({
      ...prev,
      [date]: {
        MORNING: !allAvailable,
        AFTERNOON: !allAvailable,
        EVENING: !allAvailable,
      },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Convert to API format
      const availabilityData: DayAvailability[] = Object.entries(availability).map(([date, slots]) => ({
        date,
        slots: Object.entries(slots).map(([timeSlot, isAvailable]) => ({
          timeSlot: timeSlot as TimeSlot,
          isAvailable,
        })),
      }));

      const response = await providerApi.setAvailability({ availability: availabilityData });
      
      if (response.data.success) {
        toast.success('Availability saved successfully!');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save availability');
    } finally {
      setIsSaving(false);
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
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link href="/provider/dashboard" className="mr-4 text-secondary-600 hover:text-secondary-900">
                <ArrowLeft size={24} />
              </Link>
              <h1 className="text-xl font-semibold">Set Availability</h1>
            </div>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="btn btn-primary"
            >
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={18} />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} className="mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
          </div>
        ) : (
          <>
            {/* Instructions */}
            <div className="card p-4 mb-6 bg-primary-50 border-primary-200">
              <div className="flex items-start gap-3">
                <Calendar className="text-primary-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-medium text-primary-900">Set your availability</h3>
                  <p className="text-sm text-primary-700 mt-1">
                    Select the time slots when you&apos;re available to take bookings. 
                    Green slots mean you&apos;re available, grey means unavailable.
                  </p>
                </div>
              </div>
            </div>

            {/* Time Slot Legend */}
            <div className="flex flex-wrap gap-4 mb-6">
              {TIME_SLOTS.map(slot => {
                const Icon = slot.icon;
                return (
                  <div key={slot.id} className="flex items-center gap-2 text-sm text-secondary-600">
                    <Icon size={16} />
                    <span>{slot.name}: {slot.time}</span>
                  </div>
                );
              })}
            </div>

            {/* Availability Grid */}
            <div className="space-y-4">
              {days.map(day => {
                const daySlots = availability[day.date];
                const allAvailable = daySlots && Object.values(daySlots).every(v => v);
                const noneAvailable = daySlots && Object.values(daySlots).every(v => !v);
                
                return (
                  <div key={day.date} className="card p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`text-center p-2 rounded-lg ${day.isToday ? 'bg-primary-100' : 'bg-secondary-100'}`}>
                          <div className={`text-xs ${day.isToday ? 'text-primary-600' : 'text-secondary-500'}`}>
                            {day.dayName}
                          </div>
                          <div className={`text-lg font-bold ${day.isToday ? 'text-primary-700' : 'text-secondary-900'}`}>
                            {day.dayNum}
                          </div>
                          <div className={`text-xs ${day.isToday ? 'text-primary-600' : 'text-secondary-500'}`}>
                            {day.month}
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">
                            {day.isToday ? 'Today' : day.dayName}
                          </span>
                          {allAvailable && (
                            <span className="ml-2 text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                              All slots available
                            </span>
                          )}
                          {noneAvailable && (
                            <span className="ml-2 text-xs text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                              Day off
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => toggleDay(day.date)}
                        className={`text-sm px-3 py-1 rounded-lg transition-colors ${
                          allAvailable
                            ? 'bg-red-100 text-red-600 hover:bg-red-200'
                            : 'bg-green-100 text-green-600 hover:bg-green-200'
                        }`}
                      >
                        {allAvailable ? 'Mark Day Off' : 'Mark Available'}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {TIME_SLOTS.map(slot => {
                        const Icon = slot.icon;
                        const isAvailable = daySlots?.[slot.id] ?? true;
                        
                        return (
                          <button
                            key={slot.id}
                            onClick={() => toggleSlot(day.date, slot.id)}
                            className={`relative p-3 rounded-lg border-2 transition-all ${
                              isAvailable
                                ? 'border-green-500 bg-green-50 hover:bg-green-100'
                                : 'border-secondary-200 bg-secondary-50 hover:bg-secondary-100'
                            }`}
                          >
                            {isAvailable && (
                              <div className="absolute top-1 right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                <Check size={12} className="text-white" />
                              </div>
                            )}
                            <Icon 
                              size={24} 
                              className={`mx-auto mb-1 ${isAvailable ? 'text-green-600' : 'text-secondary-400'}`} 
                            />
                            <div className={`text-sm font-medium ${isAvailable ? 'text-green-700' : 'text-secondary-500'}`}>
                              {slot.name}
                            </div>
                            <div className={`text-xs ${isAvailable ? 'text-green-600' : 'text-secondary-400'}`}>
                              {slot.time}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Save Button (Mobile) */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t md:hidden">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="btn btn-primary w-full"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="animate-spin mr-2" size={18} />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={18} className="mr-2" />
                    Save Availability
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
