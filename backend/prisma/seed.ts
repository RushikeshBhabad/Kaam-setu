import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Define ServiceCategory locally
const ServiceCategory = {
  PLUMBER: 'PLUMBER',
  ELECTRICIAN: 'ELECTRICIAN',
  AC_TECHNICIAN: 'AC_TECHNICIAN',
  RO_TECHNICIAN: 'RO_TECHNICIAN',
  APPLIANCE_REPAIR: 'APPLIANCE_REPAIR',
  CARPENTER: 'CARPENTER',
  PAINTER: 'PAINTER',
  INTERNET_CABLE_TECHNICIAN: 'INTERNET_CABLE_TECHNICIAN',
  CCTV_TECHNICIAN: 'CCTV_TECHNICIAN',
  INVERTER_UPS_TECHNICIAN: 'INVERTER_UPS_TECHNICIAN',
} as const;

const serviceTypes = [
  { category: ServiceCategory.PLUMBER, name: 'Plumber', description: 'Plumbing repairs, pipe fitting, leak fixes', icon: '🔧' },
  { category: ServiceCategory.ELECTRICIAN, name: 'Electrician', description: 'Electrical repairs, wiring, installations', icon: '⚡' },
  { category: ServiceCategory.AC_TECHNICIAN, name: 'AC Technician', description: 'AC installation, repair, servicing', icon: '❄️' },
  { category: ServiceCategory.RO_TECHNICIAN, name: 'RO Technician', description: 'Water purifier installation and repair', icon: '💧' },
  { category: ServiceCategory.APPLIANCE_REPAIR, name: 'Appliance Repair', description: 'Washing machine, refrigerator, microwave repair', icon: '🔌' },
  { category: ServiceCategory.CARPENTER, name: 'Carpenter', description: 'Furniture repair, woodwork, installations', icon: '🪚' },
  { category: ServiceCategory.PAINTER, name: 'Painter', description: 'Wall painting, polishing, waterproofing', icon: '🎨' },
  { category: ServiceCategory.INTERNET_CABLE_TECHNICIAN, name: 'Internet/Cable Technician', description: 'Internet setup, cable TV installation', icon: '📡' },
  { category: ServiceCategory.CCTV_TECHNICIAN, name: 'CCTV Technician', description: 'CCTV installation, repair, maintenance', icon: '📹' },
  { category: ServiceCategory.INVERTER_UPS_TECHNICIAN, name: 'Inverter/UPS Technician', description: 'Inverter and UPS installation and repair', icon: '🔋' },
];

const indianCities = [
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Bangalore', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
];

async function main() {
  console.log('🌱 Starting seed...');

  // Create service types
  console.log('Creating service types...');
  for (const service of serviceTypes) {
    await prisma.serviceType.upsert({
      where: { category: service.category },
      update: {},
      create: service,
    });
  }
  console.log('✅ Service types created');

  // Create admin user
  console.log('Creating admin user...');
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { phone: '9999999999' },
    update: {},
    create: {
      phone: '9999999999',
      email: 'admin@kaamsetu.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      status: 'ACTIVE',
      city: 'Mumbai',
      state: 'Maharashtra',
      isPhoneVerified: true,
      isEmailVerified: true,
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create sample customers
  console.log('Creating sample customers...');
  const customerPassword = await bcrypt.hash('customer123', 12);
  
  for (let i = 1; i <= 5; i++) {
    const cityData = indianCities[i % indianCities.length];
    const customer = await prisma.user.upsert({
      where: { phone: `98765432${10 + i}` },
      update: {},
      create: {
        phone: `98765432${10 + i}`,
        email: `customer${i}@example.com`,
        passwordHash: customerPassword,
        firstName: `Customer`,
        lastName: `${i}`,
        role: 'CUSTOMER',
        status: 'ACTIVE',
        city: cityData.city,
        state: cityData.state,
        isPhoneVerified: true,
        wallet: {
          create: {
            balance: 1000,
          },
        },
      },
    });
    console.log(`  Created customer: ${customer.email}`);
  }

  // Create sample providers
  console.log('Creating sample providers...');
  const providerPassword = await bcrypt.hash('provider123', 12);
  const allServices = await prisma.serviceType.findMany();
  
  for (let i = 1; i <= 10; i++) {
    const cityData = indianCities[i % indianCities.length];
    const service = allServices[(i - 1) % allServices.length];
    
    const provider = await prisma.user.upsert({
      where: { phone: `91234567${10 + i}` },
      update: {},
      create: {
        phone: `91234567${10 + i}`,
        email: `provider${i}@example.com`,
        passwordHash: providerPassword,
        firstName: `Provider`,
        lastName: `${i}`,
        role: 'PROVIDER',
        status: 'ACTIVE',
        city: cityData.city,
        state: cityData.state,
        isPhoneVerified: true,
        isEmailVerified: true,
        wallet: {
          create: {
            balance: 500,
          },
        },
        provider: {
          create: {
            businessName: `${service.name} Expert ${i}`,
            bio: `Experienced ${service.name.toLowerCase()} with ${3 + i} years of experience. Quality service guaranteed.`,
            experience: 3 + i,
            visitCharge: 150 + (i * 25),
            serviceRadius: 5 + (i % 5),
            verificationStatus: 'VERIFIED',
            isAvailable: true,
            isProfileComplete: true,
            averageRating: 3.5 + (Math.random() * 1.5),
            totalReviews: Math.floor(Math.random() * 50),
            totalJobsCompleted: Math.floor(Math.random() * 100),
            services: {
              create: {
                serviceTypeId: service.id,
              },
            },
          },
        },
      },
    });
    console.log(`  Created provider: ${provider.email} (${service.name})`);
  }

  // Create admin settings
  console.log('Creating admin settings...');
  await prisma.adminSettings.upsert({
    where: { id: 'default-settings' },
    update: {},
    create: {
      id: 'default-settings',
      platformCommission: 10,
      minWithdrawal: 100,
      maxWithdrawal: 50000,
    },
  });

  console.log('✅ Seed completed successfully!');
  console.log('\n📋 Login Credentials:');
  console.log('  Admin: phone=9999999999, password=admin123');
  console.log('  Customer: phone=9876543211, password=customer123');
  console.log('  Provider: phone=9123456711, password=provider123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
