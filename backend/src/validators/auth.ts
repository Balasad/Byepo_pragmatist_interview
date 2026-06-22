import { z } from 'zod';

export const superAdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const adminSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  organizationName: z.string().min(1, 'Organization name is required'),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const userSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  organizationId: z.string().uuid('Invalid organization ID format'),
});

export const userLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
