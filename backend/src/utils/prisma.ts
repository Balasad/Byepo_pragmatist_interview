import { PrismaClient } from '@prisma/client';

// Singleton — avoids opening a new connection pool on every import
export const prisma = new PrismaClient();