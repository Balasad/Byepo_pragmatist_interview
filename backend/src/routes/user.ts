import { Router, Response, Request } from 'express';
import { prisma } from '../utils/db';
import { authenticateJWT, requireRole, AuthRequest } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// 1. Authenticated check (for logged-in End Users or Org Admins)
router.get(
  '/user/feature-flags/:key',
  authenticateJWT,
  requireRole([Role.END_USER, Role.ORG_ADMIN]),
  async (req: AuthRequest, res: Response) => {
    const orgId = req.user?.organizationId;
    const { key } = req.params;

    if (!orgId) {
      res.status(400).json({ error: 'User does not belong to an organization' });
      return;
    }

    try {
      const flag = await prisma.featureFlag.findUnique({
        where: {
          organizationId_key: {
            organizationId: orgId,
            key: key,
          },
        },
      });

      res.json({
        key,
        enabled: flag ? flag.enabled : false,
      });
    } catch (error) {
      console.error('Check authenticated feature flag error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// 2. Public check (unauthenticated, checking by organizationId and key)
router.get('/public/organizations/:orgId/feature-flags/:key', async (req: Request, res: Response) => {
  const { orgId, key } = req.params;

  try {
    const flag = await prisma.featureFlag.findUnique({
      where: {
        organizationId_key: {
          organizationId: orgId,
          key: key,
        },
      },
    });

    res.json({
      key,
      enabled: flag ? flag.enabled : false,
    });
  } catch (error) {
    console.error('Check public feature flag error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
