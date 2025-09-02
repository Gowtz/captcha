import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Import middleware and routes
import { corsOptions, securityHeaders } from './middleware/security';
import executeRoutes from './routes/execute';
import siteverifyRoutes from './routes/siteverify';
import managementRoutes from './routes/management';

// Import database connection
import pool from './config/database';
import redisClient from './config/redis';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.SERVICE_PORT || 8000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

app.use(cors(corsOptions));
app.use(securityHeaders);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    }
  });
});

// API routes
app.use('/', executeRoutes);
app.use('/', siteverifyRoutes);
app.use('/api', managementRoutes);

// CDN endpoint to serve the JavaScript library
app.get('/gatekeeper.min.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // In production, serve the actual minified file
  // For now, return a simple response
  res.send(`
    // GateKeeper CDN Library
    // This should be replaced with the actual minified library in production
    console.log('GateKeeper CDN library loaded');
  `);
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Global error handler
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Global error handler:', error);
  
  res.status(error.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : error.message
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  try {
    await pool.end();
    await redisClient.quit();
    console.log('Database connections closed');
  } catch (error) {
    console.error('Error during shutdown:', error);
  }
  
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  
  try {
    await pool.end();
    await redisClient.quit();
    console.log('Database connections closed');
  } catch (error) {
    console.error('Error during shutdown:', error);
  }
  
  process.exit(0);
});



// Start server
app.listen(PORT, () => {
  
  console.log(`🚀 GateKeeper Service running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔒 Execute endpoint: http://localhost:${PORT}/execute`);
  console.log(`✅ Siteverify endpoint: http://localhost:${PORT}/siteverify`);
  console.log(`⚙️  Management API: http://localhost:${PORT}/api`);
});

export default app;
