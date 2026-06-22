import { z } from 'zod';

export const createFeatureFlagSchema = z.object({
  key: z
    .string()
    .min(1, 'Feature key is required')
    .max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Feature key can only contain alphanumeric characters, underscores, and hyphens'),
  enabled: z.boolean().optional(),
});

export const updateFeatureFlagSchema = z.object({
  key: z
    .string()
    .min(1, 'Feature key is required')
    .max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Feature key can only contain alphanumeric characters, underscores, and hyphens')
    .optional(),
  enabled: z.boolean().optional(),
});
