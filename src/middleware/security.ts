import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth.ts';

// Simple in-memory rate limiter store
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimiter = (windowMs: number, maxRequests: number, keyPrefix: string = 'global') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();

    let record = rateLimitStore.get(key);
    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + windowMs };
      rateLimitStore.set(key, record);
      return next();
    }

    record.count++;
    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests, please try again later.',
      });
    }

    next();
  };
};

// Security headers middleware
export const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'; img-src 'self' https: data: blob:;"
  );
  res.removeHeader('X-Powered-By');
  next();
};

// RBAC Authorization Middleware
export const requireRole = (requiredRole: 'USER' | 'ADMIN' | 'SUPER_ADMIN') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Authentication required.' });
    }

    const role = (user.role as string) || (user.isAdmin ? 'ADMIN' : 'USER');

    const roleHierarchy: Record<string, number> = {
      USER: 1,
      ADMIN: 2,
      SUPER_ADMIN: 3,
    };

    const userLevel = roleHierarchy[role] || 1;
    const requiredLevel = roleHierarchy[requiredRole] || 1;

    if (userLevel < requiredLevel) {
      console.warn(`[SECURITY] Access denied for user ${user.uid} with role ${role} attempting to access ${requiredRole} endpoint.`);
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient server-side privileges.',
      });
    }

    next();
  };
};
