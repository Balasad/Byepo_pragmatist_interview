import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { Role } from '@prisma/client';

const SALT_ROUNDS = 10;

export interface JWTPayload {
  userId?: string;
  email: string;
  role: Role;
  organizationId?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '1d' });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, env.jwtSecret) as JWTPayload;
}
