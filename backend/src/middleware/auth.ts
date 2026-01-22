import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

declare global {
  namespace Express {
    interface Request {
      isAdmin?: boolean;
    }
  }
}

/**
 * Middleware to require admin API key authentication
 * Expects header: X-Admin-API-Key
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-admin-api-key'];

  if (!apiKey) {
    next(new UnauthorizedError('Admin API key required'));
    return;
  }

  if (apiKey !== config.admin.apiKey) {
    next(new ForbiddenError('Invalid admin API key'));
    return;
  }

  req.isAdmin = true;
  next();
}

/**
 * Middleware to optionally check admin status without requiring it
 * Useful for endpoints that behave differently for admins
 */
export function checkAdmin(req: Request, _res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-admin-api-key'];

  if (apiKey && apiKey === config.admin.apiKey) {
    req.isAdmin = true;
  }

  next();
}

/**
 * Basic auth middleware for admin dashboard access
 * Uses simple username/password from environment
 */
export function basicAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Admin Dashboard"');
    res.status(401).json({
      error: {
        message: 'Authentication required',
        code: 'UNAUTHORIZED',
      },
    });
    return;
  }

  try {
    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');

    // In production, use proper user management
    // For now, use a simple admin/password from config
    if (username === 'admin' && password === config.admin.apiKey) {
      req.isAdmin = true;
      next();
      return;
    }

    res.setHeader('WWW-Authenticate', 'Basic realm="Admin Dashboard"');
    res.status(401).json({
      error: {
        message: 'Invalid credentials',
        code: 'UNAUTHORIZED',
      },
    });
  } catch {
    res.status(401).json({
      error: {
        message: 'Invalid authorization header',
        code: 'UNAUTHORIZED',
      },
    });
  }
}
