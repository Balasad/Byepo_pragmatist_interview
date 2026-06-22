import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL!,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  superAdminEmail: process.env.SUPER_ADMIN_EMAIL || 'superadmin@byepo.com',
  superAdminPassword: process.env.SUPER_ADMIN_PASSWORD || 'password123',
};