'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Wrench, 
  Zap, 
  Wind, 
  Droplets, 
  Tv, 
  Hammer, 
  PaintBucket, 
  Wifi, 
  Camera, 
  Battery,
  Search,
  MapPin,
  ArrowLeft,
  ChevronRight
} from 'lucide-react';

const services = [
  { icon: Wrench, name: 'Plumber', slug: 'plumber', description: 'Pipe repairs, leakage fixing, installation', color: 'bg-blue-100 text-blue-600' },
  { icon: Zap, name: 'Electrician', slug: 'electrician', description: 'Wiring, repairs, installations, safety', color: 'bg-yellow-100 text-yellow-600' },
  { icon: Wind, name: 'AC Technician', slug: 'ac-technician', description: 'AC installation, repair, servicing', color: 'bg-cyan-100 text-cyan-600' },
  { icon: Droplets, name: 'RO Technician', slug: 'ro-technician', description: 'Water purifier installation & repair', color: 'bg-sky-100 text-sky-600' },
  { icon: Tv, name: 'Appliance Repair', slug: 'appliance-repair', description: 'TV, fridge, washing machine repair', color: 'bg-purple-100 text-purple-600' },
  { icon: Hammer, name: 'Carpenter', slug: 'carpenter', description: 'Furniture repair, woodwork, fitting', color: 'bg-amber-100 text-amber-600' },
  { icon: PaintBucket, name: 'Painter', slug: 'painter', description: 'Wall painting, polishing, waterproofing', color: 'bg-pink-100 text-pink-600' },
  { icon: Wifi, name: 'Internet/Cable', slug: 'internet-cable', description: 'WiFi setup, cable TV, networking', color: 'bg-green-100 text-green-600' },
  { icon: Camera, name: 'CCTV Technician', slug: 'cctv-technician', description: 'CCTV installation, repair, monitoring', color: 'bg-red-100 text-red-600' },
  { icon: Battery, name: 'Inverter/UPS', slug: 'inverter-ups', description: 'Inverter, UPS, battery services', color: 'bg-orange-100 text-orange-600' },
];

const cities = [
  'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 
  'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow'
];

export default function ServicesPage() {
  const router = useRouter();
  const [selectedCity, setSelectedCity] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = services.filter(service =>
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleServiceClick = (serviceSlug: string) => {
    const params = new URLSearchParams();
    params.set('service', serviceSlug);
    if (selectedCity) {
      params.set('city', selectedCity);
    }
    router.push(`/providers?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-secondary-600 hover:text-secondary-900">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <span className="text-2xl font-bold text-primary-600">KaamSetu</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-secondary-600 hover:text-secondary-900 font-medium">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-secondary-900 mb-2">Find Services</h1>
          <p className="text-secondary-600">Choose a service to find verified professionals in your area</p>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10"
              />
            </div>
            
            {/* City Selector */}
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="input pl-10 pr-10 appearance-none min-w-[200px]"
              >
                <option value="">All Cities</option>
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const Icon = service.icon;
            return (
              <button
                key={service.slug}
                onClick={() => handleServiceClick(service.slug)}
                className="bg-white rounded-xl shadow-sm p-6 text-left hover:shadow-md transition-all duration-200 border border-transparent hover:border-primary-200 group"
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg ${service.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-secondary-900 group-hover:text-primary-600 flex items-center gap-2">
                      {service.name}
                      <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="text-sm text-secondary-500 mt-1">{service.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filteredServices.length === 0 && (
          <div className="text-center py-12">
            <p className="text-secondary-600">No services found matching your search.</p>
          </div>
        )}

        {/* CTA Section */}
        <div className="mt-12 bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-2">Are you a skilled worker?</h2>
          <p className="mb-4 opacity-90">Join KaamSetu and get more customers in your city</p>
          <Link 
            href="/register?role=PROVIDER" 
            className="inline-block bg-white text-primary-600 px-6 py-3 rounded-lg font-semibold hover:bg-primary-50 transition-colors"
          >
            Register as Provider
          </Link>
        </div>
      </div>
    </div>
  );
}
