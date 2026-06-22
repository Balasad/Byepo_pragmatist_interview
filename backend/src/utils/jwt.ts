import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'END_USER';

export interface TokenPayload {
  userId: string;
  role: Role;
  organizationId?: string | null;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '8h' });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
}