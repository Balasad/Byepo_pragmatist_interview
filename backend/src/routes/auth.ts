import { Router, Request, Response } from 'express';
import { prisma } from '../utils/db';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';
import {
  superAdminLoginSchema,
  adminSignupSchema,
  adminLoginSchema,
  userSignupSchema,
  userLoginSchema,
} from '../validators/auth';
import { env } from '../config/env';
import { Role } from '@prisma/client';

const router = Router();

// 1. Super Admin Login (static credentials)
router.post('/super-admin/login', async (req: Request, res: Response) => {
  const result = superAdminLoginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { email, password } = result.data;

  if (email === env.superAdminEmail && password === env.superAdminPassword) {
    const token = generateToken({
      email,
      role: Role.SUPER_ADMIN,
    });
    res.json({ token, email, role: Role.SUPER_ADMIN });
    return;
  }

  res.status(401).json({ error: 'Invalid super-admin credentials' });
});

// 2. Org Admin Signup (Creates organization and admin user)
router.post('/admin/signup', async (req: Request, res: Response) => {
  const result = adminSignupSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { email, password, organizationName } = result.data;

  try {
    // Check if email already registered
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    const hashedPassword = await hashPassword(password);

    // Create organization and user atomically
    const resultTx = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: organizationName },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash: hashedPassword,
          role: Role.ORG_ADMIN,
          organizationId: org.id,
        },
      });

      return { org, user };
    });

    const token = generateToken({
      userId: resultTx.user.id,
      email: resultTx.user.email,
      role: Role.ORG_ADMIN,
      organizationId: resultTx.org.id,
    });

    res.status(201).json({
      token,
      user: {
        id: resultTx.user.id,
        email: resultTx.user.email,
        role: resultTx.user.role,
        organizationId: resultTx.org.id,
      },
    });
  } catch (error) {
    console.error('Org Admin Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. Org Admin Login
router.post('/admin/login', async (req: Request, res: Response) => {
  const result = adminLoginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { email, password } = result.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: true },
    });

    if (!user || user.role !== Role.ORG_ADMIN) {
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: Role.ORG_ADMIN,
      organizationId: user.organizationId,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        organizationName: user.organization.name,
      },
    });
  } catch (error) {
    console.error('Org Admin Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. End User Signup (associated with an existing organization)
router.post('/user/signup', async (req: Request, res: Response) => {
  const result = userSignupSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { email, password, organizationId } = result.data;

  try {
    // Check if organization exists
    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) {
      res.status(400).json({ error: 'Organization does not exist' });
      return;
    }

    // Check if email already registered
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        role: Role.END_USER,
        organizationId,
      },
    });

    res.status(201).json({
      message: 'End user registered successfully',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
      },
    });
  } catch (error) {
    console.error('End User Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 5. End User Login
router.post('/user/login', async (req: Request, res: Response) => {
  const result = userLoginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ errors: result.error.errors });
    return;
  }

  const { email, password } = result.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: true },
    });

    if (!user || user.role !== Role.END_USER) {
      res.status(401).json({ error: 'Invalid user credentials' });
      return;
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid user credentials' });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: Role.END_USER,
      organizationId: user.organizationId,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        organizationName: user.organization.name,
      },
    });
  } catch (error) {
    console.error('End User Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
