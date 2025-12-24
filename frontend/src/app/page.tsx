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
  Star,
  Shield,
  Clock,
  MapPin,
  ChevronRight
} from 'lucide-react';

const services = [
  { icon: Wrench, name: 'Plumber', color: 'bg-blue-100 text-blue-600' },
  { icon: Zap, name: 'Electrician', color: 'bg-yellow-100 text-yellow-600' },
  { icon: Wind, name: 'AC Technician', color: 'bg-cyan-100 text-cyan-600' },
  { icon: Droplets, name: 'RO Technician', color: 'bg-sky-100 text-sky-600' },
  { icon: Tv, name: 'Appliance Repair', color: 'bg-purple-100 text-purple-600' },
  { icon: Hammer, name: 'Carpenter', color: 'bg-amber-100 text-amber-600' },
  { icon: PaintBucket, name: 'Painter', color: 'bg-pink-100 text-pink-600' },
  { icon: Wifi, name: 'Internet/Cable', color: 'bg-green-100 text-green-600' },
  { icon: Camera, name: 'CCTV Technician', color: 'bg-red-100 text-red-600' },
  { icon: Battery, name: 'Inverter/UPS', color: 'bg-orange-100 text-orange-600' },
];

const features = [
  {
    icon: Shield,
    title: 'Verified Professionals',
    description: 'All service providers are verified with ID proof and background checks',
  },
  {
    icon: Star,
    title: 'Rating Based',
    description: 'Choose professionals based on customer ratings and reviews',
  },
  {
    icon: Clock,
    title: 'Flexible Scheduling',
    description: 'Book at your convenience - morning, afternoon, or evening slots',
  },
  {
    icon: MapPin,
    title: 'City-wise Services',
    description: 'Find skilled workers in your city, covering all major Indian cities',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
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

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-50 to-primary-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-6">
              Find Trusted Skilled Workers
              <br />
              <span className="text-primary-600">In Your City</span>
            </h1>
            <p className="text-xl text-secondary-600 mb-8 max-w-2xl mx-auto">
              Book verified plumbers, electricians, AC technicians, and more. 
              Transparent pricing, real reviews, no middlemen.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/services" className="btn btn-primary text-lg px-8 py-3">
                Find Services
              </Link>
              <Link href="/register?role=PROVIDER" className="btn btn-outline text-lg px-8 py-3">
                Join as Provider
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-secondary-900 mb-12">
            Our Services
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {services.map((service) => (
              <Link
                key={service.name}
                href={`/services?category=${service.name.toUpperCase().replace(/\//g, '_').replace(/ /g, '_')}`}
                className="card p-6 hover:shadow-md transition-shadow text-center group"
              >
                <div className={`w-14 h-14 rounded-full ${service.color} flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform`}>
                  <service.icon className="w-7 h-7" />
                </div>
                <span className="font-medium text-secondary-800">{service.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-secondary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-secondary-900 mb-12">
            Why Choose KaamSetu?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-secondary-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-secondary-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-secondary-900 mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary-600 text-white text-xl font-bold flex items-center justify-center mx-auto mb-4">
                1
              </div>
              <h3 className="text-lg font-semibold text-secondary-900 mb-2">
                Search & Select
              </h3>
              <p className="text-secondary-600">
                Browse verified professionals in your city, compare ratings and prices
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary-600 text-white text-xl font-bold flex items-center justify-center mx-auto mb-4">
                2
              </div>
              <h3 className="text-lg font-semibold text-secondary-900 mb-2">
                Book & Chat
              </h3>
              <p className="text-secondary-600">
                Book a time slot, describe your problem, and chat with the provider
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary-600 text-white text-xl font-bold flex items-center justify-center mx-auto mb-4">
                3
              </div>
              <h3 className="text-lg font-semibold text-secondary-900 mb-2">
                Get Service & Pay
              </h3>
              <p className="text-secondary-600">
                Get quality service at your doorstep, pay securely after completion
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-primary-100 text-lg mb-8">
            Join thousands of satisfied customers and skilled workers
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="btn bg-white text-primary-600 hover:bg-primary-50 text-lg px-8 py-3">
              Sign Up as Customer
            </Link>
            <Link href="/register?role=PROVIDER" className="btn bg-primary-700 text-white hover:bg-primary-800 text-lg px-8 py-3">
              Register as Provider
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondary-900 text-secondary-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <span className="text-2xl font-bold text-white">KaamSetu</span>
              <p className="mt-4 text-sm">
                India's trusted platform for booking skilled workers. 
                Connecting customers with verified professionals since 2024.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Services</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/services?category=PLUMBER" className="hover:text-white">Plumbers</Link></li>
                <li><Link href="/services?category=ELECTRICIAN" className="hover:text-white">Electricians</Link></li>
                <li><Link href="/services?category=AC_TECHNICIAN" className="hover:text-white">AC Technicians</Link></li>
                <li><Link href="/services?category=CARPENTER" className="hover:text-white">Carpenters</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/about" className="hover:text-white">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
                <li><Link href="/careers" className="hover:text-white">Careers</Link></li>
                <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/help" className="hover:text-white">Help Center</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/safety" className="hover:text-white">Safety</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-secondary-700 mt-8 pt-8 text-center text-sm">
            <p>© 2024 KaamSetu. All rights reserved. Made with ❤️ in India</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
