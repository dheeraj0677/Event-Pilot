import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, clearTestDB, createAuthedAgent, extractCookiesAndCsrf, startTestDB, stopTestDB } from './setup';
import { User } from '../src/models';

describe('Authentication, CSRF & RBAC', () => {
  beforeAll(async () => {
    await startTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await stopTestDB();
  });

  it('registers student and ignores spoofed admin role', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Student',
      email: 'alice@vitap.test',
      password: 'Password1',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alice@vitap.test' });
    expect(dbUser?.role).toBe('student');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@vitap.test',
      password: 'Password1',
    });
    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob 2',
      email: 'BOB@vitap.test',
      password: 'Password1',
    });
    expect(dup.status).toBe(409);
  });

  it('rejects invalid credentials with generic 401', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Carol',
      email: 'carol@vitap.test',
      password: 'Password1',
    });
    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'carol@vitap.test',
      password: 'WrongPassword1',
    });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('enforces CSRF header on mutating cookie-authenticated requests', async () => {
    const { cookies } = await createAuthedAgent({
      name: 'Dave',
      email: 'dave@vitap.test',
      password: 'Password1',
      role: 'student',
    });
    const res = await request(app)
      .patch('/api/v1/auth/me')
      .set('Cookie', cookies)
      .send({ name: 'Dave Updated' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_INVALID');
  });

  it('blocks students from admin endpoints and blocks suspended users immediately', async () => {
    const admin = await createAuthedAgent({
      name: 'Admin',
      email: 'admin@vitap.test',
      password: 'Password1',
      role: 'admin',
    });
    const student = await createAuthedAgent({
      name: 'Eve',
      email: 'eve@vitap.test',
      password: 'Password1',
      role: 'student',
    });

    const forbidden = await request(app)
      .get('/api/v1/admin/users')
      .set('Cookie', student.cookies);
    expect(forbidden.status).toBe(403);

    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${student.user._id}/status`)
      .set('Cookie', admin.cookies)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'suspended', reason: 'Policy violation test' });
    expect(suspendRes.status).toBe(200);

    const blockedMe = await request(app).get('/api/v1/auth/me').set('Cookie', student.cookies);
    expect(blockedMe.status).toBe(401);
  });

  it('rotates refresh token cleanly and revokes family on reuse', async () => {
    const loginRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Frank',
      email: 'frank@vitap.test',
      password: 'Password1',
    });
    const first = extractCookiesAndCsrf(loginRes);

    const refresh1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first.cookies)
      .set('X-CSRF-Token', first.csrfToken);
    expect(refresh1.status).toBe(200);

    // Replaying first (revoked) refresh cookie must fail with REFRESH_REUSED
    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first.cookies)
      .set('X-CSRF-Token', first.csrfToken);
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_REUSED');
  });
});
