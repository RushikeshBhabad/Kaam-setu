import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import fs from 'fs';

import config from './config';
import routes from './routes';
import { errorHandler, notFound } from './middleware/errorHandler';
import { initializeSocket } from './socket';

// Create Express app
const app = express();

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Ensure upload directory exists
const uploadDir = path.resolve(config.upload.dir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(uploadDir));

// API routes
app.use('/api', routes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Initialize Socket.IO
initializeSocket(io);

// Handle port in use error
httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Port ${config.port} is already in use!`);
    console.log('Run this command to free the port:');
    console.log(`  kill -9 $(lsof -ti:${config.port})`);
    console.log('\nOr use a different port by setting PORT in .env\n');
    process.exit(1);
  } else {
    throw err;
  }
});

// Start server
httpServer.listen(config.port, () => {
  console.log('\n');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   🛠️  KaamSetu - Urban Skilled Workers Booking Platform');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`   🚀 Server running on: http://localhost:${config.port}`);
  console.log(`   📡 Socket.IO enabled`);
  console.log(`   🔧 Environment: ${config.env}`);
  console.log(`   📊 API Docs: http://localhost:${config.port}/api/health`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export { app, httpServer, io };
