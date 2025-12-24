# KaamSetu - Urban Skilled Workers Booking Platform

A full-stack web application for booking skilled workers (plumbers, electricians, carpenters, etc.) in Indian cities. Built with Next.js, Node.js/Express, PostgreSQL, and Socket.IO.

## 🌟 Features

### For Customers
- 🔍 **Search & Discovery**: Find skilled workers by service type, location, and ratings
- 📅 **Easy Booking**: Book services with preferred date and time slots
- 💬 **Real-time Chat**: Communicate with service providers via Socket.IO
- 💳 **Mock Payments**: Simulated payment with escrow system
- ⭐ **Reviews & Ratings**: Rate providers after service completion

### For Service Providers
- 📊 **Dashboard**: Track bookings, earnings, and ratings
- 📆 **Availability Management**: Set working hours and available slots
- 💰 **Wallet System**: Track earnings with withdrawal support
- ✅ **Verification System**: Get verified for better visibility

### For Admins
- 👥 **Provider Verification**: Approve/reject provider registrations
- ⚖️ **Dispute Resolution**: Handle customer-provider disputes
- 📈 **Analytics**: Platform-wide statistics and insights

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.IO
- **Cache**: Redis
- **Auth**: JWT with bcrypt

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form
- **Icons**: Lucide React

## 📦 Project Structure

```
kaamSetu/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── seed.ts            # Seed data
│   ├── src/
│   │   ├── config/            # App configuration
│   │   ├── controllers/       # Route handlers
│   │   ├── middleware/        # Auth, validation, error handling
│   │   ├── routes/            # API routes
│   │   ├── socket/            # WebSocket handlers
│   │   ├── types/             # TypeScript types
│   │   ├── utils/             # Helper functions
│   │   └── index.ts           # Entry point
│   ├── .env                   # Environment variables
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── app/               # Next.js app router pages
    │   │   ├── admin/         # Admin dashboard
    │   │   ├── bookings/      # Booking pages
    │   │   ├── chats/         # Chat interface
    │   │   ├── dashboard/     # Customer dashboard
    │   │   ├── login/         # Login page
    │   │   ├── provider/      # Provider pages
    │   │   ├── providers/     # Provider listing & detail
    │   │   ├── register/      # Registration page
    │   │   └── verify-otp/    # OTP verification
    │   ├── lib/               # API client, socket
    │   └── store/             # Zustand store
    ├── .env.local             # Environment variables
    └── package.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- npm or yarn

### 1. Clone & Install

```bash
cd kaamSetu

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup

```bash
# Start PostgreSQL and create database
createdb kaamsetu

# Start Redis server
redis-server

# From backend directory, run migrations
cd backend
npx prisma migrate dev --name init

# Seed the database
npx prisma db seed
```

### 3. Environment Configuration

Backend `.env` is already configured for local development:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kaamsetu"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
PORT=5000
```

Frontend `.env.local` is also configured:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

### 4. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:3000

## 📱 Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/login` | User login |
| `/register` | User registration |
| `/verify-otp` | Phone verification |
| `/dashboard` | Customer dashboard |
| `/providers` | Browse providers |
| `/providers/[id]` | Provider detail & booking |
| `/bookings` | Customer bookings |
| `/bookings/[id]` | Booking details |
| `/chats` | Chat interface |
| `/provider/dashboard` | Provider dashboard |
| `/provider/bookings` | Provider bookings |
| `/provider/wallet` | Provider wallet |
| `/admin` | Admin dashboard |

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/verify-otp` - Verify OTP
- `GET /api/auth/profile` - Get profile

### Providers
- `GET /api/providers/search` - Search providers
- `GET /api/providers/:id` - Get provider details
- `GET /api/providers/:id/availability` - Get availability

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/my-bookings` - Get user's bookings
- `GET /api/bookings/:id` - Get booking details
- `POST /api/bookings/:id/cancel` - Cancel booking

### Payments
- `POST /api/payments/initiate` - Initiate payment
- `POST /api/payments/:id/mock-complete` - Complete mock payment
- `GET /api/payments/wallet` - Get wallet balance
- `POST /api/payments/wallet/withdraw` - Withdraw funds

### Chat
- `GET /api/chats` - Get all chats
- `GET /api/chats/:id/messages` - Get messages
- `POST /api/chats/:id/messages` - Send message

### Admin
- `GET /api/admin/analytics` - Get platform analytics
- `GET /api/admin/providers` - List providers
- `PUT /api/admin/providers/:id/verify` - Verify provider
- `GET /api/admin/disputes` - Get disputes

## 🔌 WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `join_chat` | Client → Server | Join chat room |
| `leave_chat` | Client → Server | Leave chat room |
| `send_message` | Client → Server | Send message |
| `new_message` | Server → Client | New message notification |
| `typing` | Client → Server | User typing indicator |
| `user_typing` | Server → Client | Typing notification |
| `booking_update` | Server → Client | Booking status change |

## 👤 Test Accounts

After seeding, you can use:

| Role | Phone | Password |
|------|-------|----------|
| Customer | 9999999991 | password123 |
| Provider | 9999999992 | password123 |
| Admin | 9999999990 | admin123 |

**Note**: OTPs are printed to the terminal console during local development.

## 🎨 Service Categories

- Plumbing 🔧
- Electrical ⚡
- Carpentry 🪚
- Painting 🎨
- Cleaning 🧹
- Appliance Repair 📺
- AC Repair ❄️
- Pest Control 🦟
- Beauty & Wellness 💇
- Other 🔨

## 💡 Key Features Implementation

### Mock Payment Flow
1. Customer confirms booking
2. Customer initiates payment → Creates payment record
3. Mock payment completes → Funds held in escrow
4. Provider completes service
5. Funds released to provider's wallet
6. Provider can withdraw to bank (simulated)

### Booking Status Flow
```
PENDING → CONFIRMED → IN_PROGRESS → COMPLETED
    ↘ CANCELLED ↙
```

### Verification System
- Providers must complete profile
- Admin reviews and approves
- Verified badge shown to customers

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on auth endpoints
- Input validation with Joi
- XSS protection
- CORS configuration

## 📝 License

MIT License - feel free to use for learning and development.

## 🙏 Credits

Built as a demonstration of a full-stack booking platform for Indian urban service workers.
# Kaam-setu
