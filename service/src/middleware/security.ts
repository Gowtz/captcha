import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import redisClient from '../config/redis';

// Rate limiting for execute endpoint
export const executeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many verification requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for siteverify endpoint
export const siteVerifyRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // higher limit for server-to-server verification
  message: {
    success: false,
    error: 'Too many verification requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for management endpoints
export const managementRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: {
    success: false,
    error: 'Too many management requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// CORS configuration
export const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);
    
    // In production, you should maintain a whitelist of allowed domains
    // For now, we'll allow all origins but log them
    console.log('CORS request from origin:', origin);
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-API-Key', 'Origin', 'Accept'],
  exposedHeaders: ['Content-Length', 'X-Requested-With'],
  preflightContinue: false,
  optionsSuccessStatus: 204
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Remove server signature
  res.removeHeader('X-Powered-By');
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  next();
};

// API Key authentication middleware
export const authenticateApiKey = async (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string;
  
  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: 'API key required'
    });
  }

  try {
    // Check if API key exists in cache
    const cachedKey = await redisClient.get(`api_key:${apiKey}`);
    if (cachedKey) {
      req.apiKey = JSON.parse(cachedKey);
      return next();
    }

    // If not in cache, check database (implement this based on your needs)
    // For now, we'll accept any API key for development
    req.apiKey = { key: apiKey, permissions: ['read', 'write'] };
    
    // Cache the result
    await redisClient.setEx(`api_key:${apiKey}`, 3600, JSON.stringify(req.apiKey));
    
    next();
  } catch (error) {
    console.error('API key authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication service unavailable'
    });
  }
};

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      apiKey?: {
        key: string;
        permissions: string[];
      };
    }
  }
}
