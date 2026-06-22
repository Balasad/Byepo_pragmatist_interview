import { Response, NextFunction } from 'express';
import { Request as ExpressRequest } from 'express';
import { verifyToken, JWTPayload } from '../utils/auth';
import { Role } from '@prisma/client';

export interface AuthRequest extends ExpressRequest {
  user?: JWTPayload;
}

export function authenticateJWT(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Access token missing or invalid' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Access token expired or invalid' });
    return;
  }
}

export function requireRole(allowedRoles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Access forbidden: insufficient permissions' });
      return;
    }

    next();
  };
}
