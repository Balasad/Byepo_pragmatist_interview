import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/index';
import { prisma } from '../src/utils/db';
import { env } from '../src/config/env';

// Helper to clean up database
async function cleanDatabase() {
  await prisma.featureFlag.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.organization.deleteMany({});
}

beforeAll(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.$disconnect();
});

describe('Feature Flag Management System API Tests', () => {
  let superAdminToken: string;
  let orgId1: string;
  let orgAdminToken1: string;
  let endUserToken1: string;
  let flagId: string;

  const testOrgName = 'Test Organization 1';
  const testAdminEmail = 'admin1@test.com';
  const testAdminPassword = 'password123';
  const testUserEmail = 'user1@test.com';
  const testUserPassword = 'password123';

  // --- SUPER ADMIN TESTS ---
  describe('Super Admin Operations', () => {
    it('should login super admin with static credentials', async () => {
      const res = await request(app)
        .post('/api/auth/super-admin/login')
        .send({
          email: env.superAdminEmail,
          password: env.superAdminPassword,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.role).toBe('SUPER_ADMIN');
      superAdminToken = res.body.token;
    });

    it('should reject super admin login with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/super-admin/login')
        .send({
          email: env.superAdminEmail,
          password: 'wrongpassword',
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('error');
    });

    it('should create a new organization as super admin', async () => {
      const res = await request(app)
        .post('/api/super-admin/organizations')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ name: 'Super Admin Created Org' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Super Admin Created Org');
    });

    it('should list all organizations as super admin', async () => {
      const res = await request(app)
        .get('/api/super-admin/organizations')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('should block organization creation for non-super admins', async () => {
      const res = await request(app)
        .post('/api/super-admin/organizations')
        .send({ name: 'Unauthorized Org' });

      expect(res.status).toBe(401);
    });
  });

  // --- ORG ADMIN TESTS ---
  describe('Organization Admin Operations', () => {
    it('should register a new Org Admin and automatically create an organization', async () => {
      const res = await request(app)
        .post('/api/auth/admin/signup')
        .send({
          email: testAdminEmail,
          password: testAdminPassword,
          organizationName: testOrgName,
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('organizationId');
      expect(res.body.user.email).toBe(testAdminEmail);
      expect(res.body.user.role).toBe('ORG_ADMIN');

      orgAdminToken1 = res.body.token;
      orgId1 = res.body.user.organizationId;
    });

    it('should login an existing Org Admin', async () => {
      const res = await request(app)
        .post('/api/auth/admin/login')
        .send({
          email: testAdminEmail,
          password: testAdminPassword,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe(testAdminEmail);
    });
  });

  // --- FEATURE FLAG CRUD ---
  describe('Feature Flag CRUD Operations', () => {
    it('should create a feature flag for the organization', async () => {
      const res = await request(app)
        .post('/api/admin/feature-flags')
        .set('Authorization', `Bearer ${orgAdminToken1}`)
        .send({
          key: 'new_dashboard_v2',
          enabled: true,
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.key).toBe('new_dashboard_v2');
      expect(res.body.enabled).toBe(true);
      expect(res.body.organizationId).toBe(orgId1);

      flagId = res.body.id;
    });

    it('should prevent duplicate feature flag keys within the same organization', async () => {
      const res = await request(app)
        .post('/api/admin/feature-flags')
        .set('Authorization', `Bearer ${orgAdminToken1}`)
        .send({
          key: 'new_dashboard_v2',
          enabled: false,
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    it('should list feature flags for organization', async () => {
      const res = await request(app)
        .get('/api/admin/feature-flags')
        .set('Authorization', `Bearer ${orgAdminToken1}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].key).toBe('new_dashboard_v2');
    });

    it('should update a feature flag status', async () => {
      const res = await request(app)
        .patch(`/api/admin/feature-flags/${flagId}`)
        .set('Authorization', `Bearer ${orgAdminToken1}`)
        .send({
          enabled: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.enabled).toBe(false);
    });
  });

  // --- END USER & PUBLIC CHECKS ---
  describe('End User Operations and Flag Checking', () => {
    it('should register an End User for the organization', async () => {
      const res = await request(app)
        .post('/api/auth/user/signup')
        .send({
          email: testUserEmail,
          password: testUserPassword,
          organizationId: orgId1,
        });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe(testUserEmail);
      expect(res.body.user.role).toBe('END_USER');
    });

    it('should login the End User', async () => {
      const res = await request(app)
        .post('/api/auth/user/login')
        .send({
          email: testUserEmail,
          password: testUserPassword,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      endUserToken1 = res.body.token;
    });

    it('should check if a feature flag is enabled via authenticated user check', async () => {
      const res = await request(app)
        .get('/api/user/feature-flags/new_dashboard_v2')
        .set('Authorization', `Bearer ${endUserToken1}`);

      expect(res.status).toBe(200);
      expect(res.body.key).toBe('new_dashboard_v2');
      expect(res.body.enabled).toBe(false); // updated to false in previous step
    });

    it('should check if a feature flag is enabled via public API', async () => {
      const res = await request(app)
        .get(`/api/public/organizations/${orgId1}/feature-flags/new_dashboard_v2`);

      expect(res.status).toBe(200);
      expect(res.body.key).toBe('new_dashboard_v2');
      expect(res.body.enabled).toBe(false);
    });

    it('should return enabled false for non-existent feature flags', async () => {
      const res = await request(app)
        .get(`/api/public/organizations/${orgId1}/feature-flags/non_existent_key`);

      expect(res.status).toBe(200);
      expect(res.body.enabled).toBe(false);
    });
  });

  // --- CLEANUP & DELETION ---
  describe('Cleanup operations', () => {
    it('should delete a feature flag', async () => {
      const res = await request(app)
        .delete(`/api/admin/feature-flags/${flagId}`)
        .set('Authorization', `Bearer ${orgAdminToken1}`);

      expect(res.status).toBe(200);

      // Verify it is gone
      const verifyRes = await request(app)
        .get('/api/admin/feature-flags')
        .set('Authorization', `Bearer ${orgAdminToken1}`);
      expect(verifyRes.body.length).toBe(0);
    });
  });
});
