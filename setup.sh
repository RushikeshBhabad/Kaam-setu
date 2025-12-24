#!/bin/bash

# KaamSetu Setup Script
# This script helps set up the development environment

echo "🚀 KaamSetu - Setup Script"
echo "=========================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "⚠️ Node.js version 18+ recommended. Current: $(node -v)"
fi

echo "✅ Node.js $(node -v) detected"

# Check if PostgreSQL is running
if ! command -v psql &> /dev/null; then
    echo "⚠️ PostgreSQL CLI not found. Make sure PostgreSQL is installed and running."
else
    echo "✅ PostgreSQL CLI found"
fi

# Check if Redis is available
if ! command -v redis-cli &> /dev/null; then
    echo "⚠️ Redis CLI not found. Redis is required for OTP and caching."
else
    echo "✅ Redis CLI found"
fi

echo ""
echo "📦 Installing dependencies..."
echo ""

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install --legacy-peer-deps
if [ $? -ne 0 ]; then
    echo "❌ Backend installation failed"
    exit 1
fi
echo "✅ Backend dependencies installed"

# Install frontend dependencies
echo ""
echo "Installing frontend dependencies..."
cd ../frontend
npm install --legacy-peer-deps
if [ $? -ne 0 ]; then
    echo "❌ Frontend installation failed"
    exit 1
fi
echo "✅ Frontend dependencies installed"

cd ..

echo ""
echo "✨ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Make sure PostgreSQL is running and create database:"
echo "   createdb kaamsetu"
echo ""
echo "2. Make sure Redis is running:"
echo "   redis-server"
echo ""
echo "3. Run database migrations (from backend folder):"
echo "   cd backend && npx prisma migrate dev --name init"
echo ""
echo "4. Seed the database:"
echo "   npx prisma db seed"
echo ""
echo "5. Start the backend server:"
echo "   cd backend && npm run dev"
echo ""
echo "6. Start the frontend (in another terminal):"
echo "   cd frontend && npm run dev"
echo ""
echo "📱 Then open http://localhost:3000 in your browser"
echo ""
echo "Test accounts (after seeding):"
echo "  Customer: 9999999991 / password123"
echo "  Provider: 9999999992 / password123"
echo "  Admin:    9999999990 / admin123"
