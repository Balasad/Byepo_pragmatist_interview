import { Router, Response } from 'express';
import { prisma } from '../utils/db';
import { authenticateJWT, requireRole, AuthRequest } from '../middleware/auth';
import { createOrganizationSchema } from '../validators/organization';
import { Role } from '@prisma/client';

const router = Router();

// Apply auth middleware to all routes in this router
router.use(authenticateJWT);
router.use(requireRole([Role.SUPER_ADMIN]));

// 1. Create a new organization
router.post('/organizations', async (req: AuthRequest, res: Response) => {
  const result = createOrganizationSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { name } = result.data;

  try {
    const org = await prisma.organization.create({
      data: { name },
    });
    res.status(201).json(org);
  } catch (error) {
    console.error('Create organization error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. View list of organizations
router.get('/organizations', async (req: AuthRequest, res: Response) => {
  try {
    const organizations = await prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { users: true, featureFlags: true },
        },
      },
    });
    res.json(organizations);
  } catch (error) {
    console.error('List organizations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
