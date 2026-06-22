import { Router, Response } from 'express';
import { prisma } from '../utils/db';
import { authenticateJWT, requireRole, AuthRequest } from '../middleware/auth';
import { createFeatureFlagSchema, updateFeatureFlagSchema } from '../validators/featureFlag';
import { Role } from '@prisma/client';

const router = Router();

// Apply auth middleware to all routes in this router
router.use(authenticateJWT);
router.use(requireRole([Role.ORG_ADMIN]));

// 1. Get all feature flags for the admin's organization
router.get('/feature-flags', async (req: AuthRequest, res: Response) => {
  const orgId = req.user?.organizationId;
  if (!orgId) {
    res.status(400).json({ error: 'User does not belong to an organization' });
    return;
  }

  try {
    const flags = await prisma.featureFlag.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(flags);
  } catch (error) {
    console.error('Get feature flags error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. Create a feature flag
router.post('/feature-flags', async (req: AuthRequest, res: Response) => {
  const orgId = req.user?.organizationId;
  if (!orgId) {
    res.status(400).json({ error: 'User does not belong to an organization' });
    return;
  }

  const result = createFeatureFlagSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { key, enabled } = result.data;

  try {
    // Check if key already exists in this organization
    const existingFlag = await prisma.featureFlag.findUnique({
      where: {
        organizationId_key: {
          organizationId: orgId,
          key: key,
        },
      },
    });

    if (existingFlag) {
      res.status(400).json({ error: 'Feature flag key already exists in this organization' });
      return;
    }

    const newFlag = await prisma.featureFlag.create({
      data: {
        key,
        enabled: enabled ?? false,
        organizationId: orgId,
      },
    });

    res.status(201).json(newFlag);
  } catch (error) {
    console.error('Create feature flag error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. Update a feature flag (enable/disable or key rename)
router.patch('/feature-flags/:id', async (req: AuthRequest, res: Response) => {
  const orgId = req.user?.organizationId;
  const { id } = req.params;

  if (!orgId) {
    res.status(400).json({ error: 'User does not belong to an organization' });
    return;
  }

  const result = updateFeatureFlagSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { key, enabled } = result.data;

  try {
    // Ensure the flag exists and belongs to this organization
    const flag = await prisma.featureFlag.findUnique({
      where: { id },
    });

    if (!flag || flag.organizationId !== orgId) {
      res.status(404).json({ error: 'Feature flag not found' });
      return;
    }

    // If key is being updated, check that it's unique within the organization
    if (key && key !== flag.key) {
      const existingFlag = await prisma.featureFlag.findUnique({
        where: {
          organizationId_key: {
            organizationId: orgId,
            key: key,
          },
        },
      });

      if (existingFlag) {
        res.status(400).json({ error: 'Feature flag key already exists in this organization' });
        return;
      }
    }

    const updatedFlag = await prisma.featureFlag.update({
      where: { id },
      data: {
        ...(key !== undefined && { key }),
        ...(enabled !== undefined && { enabled }),
      },
    });

    res.json(updatedFlag);
  } catch (error) {
    console.error('Update feature flag error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. Delete a feature flag
router.delete('/feature-flags/:id', async (req: AuthRequest, res: Response) => {
  const orgId = req.user?.organizationId;
  const { id } = req.params;

  if (!orgId) {
    res.status(400).json({ error: 'User does not belong to an organization' });
    return;
  }

  try {
    // Ensure the flag exists and belongs to this organization
    const flag = await prisma.featureFlag.findUnique({
      where: { id },
    });

    if (!flag || flag.organizationId !== orgId) {
      res.status(404).json({ error: 'Feature flag not found' });
      return;
    }

    await prisma.featureFlag.delete({
      where: { id },
    });

    res.json({ message: 'Feature flag deleted successfully' });
  } catch (error) {
    console.error('Delete feature flag error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
