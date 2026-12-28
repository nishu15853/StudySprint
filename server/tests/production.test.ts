import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { resetEnvCache, type AppEnv } from '../src/config/env.js';
import { UserModel } from '../src/models/User.js';

let mongod: MongoMemoryServer;
let app: Express;
let tempDist: string;

const PROD_ORIGIN = 'https://studysprint.onrender.com';

describe('StudySprint Production Single-Service & Security Regression', () => {
  beforeAll(async () => {
    tempDist = fs.mkdtempSync(path.join(os.tmpdir(), 'studysprint-dist-'));
    fs.mkdirSync(path.join(tempDist, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(tempDist, 'index.html'),
      '<!doctype html><html><body><div id="root">SPA_OK</div></body></html>',
      'utf8',
    );
    fs.writeFileSync(
      path.join(tempDist, 'assets', 'app-abc123.js'),
      'console.log("asset");',
      'utf8',
    );

    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 30_000 },
    });
    const mongoUri = mongod.getUri('studyos_prod_test');

    process.env.NODE_ENV = 'production';
    process.env.PORT = '10000';
    process.env.MONGODB_URI = mongoUri;
    process.env.SESSION_SECRET = 'prod-test-secret-with-more-than-32-chars-entropy-12345';
    process.env.CLIENT_URL = PROD_ORIGIN;
    resetEnvCache();

    await connectDatabase(mongoUri);

    const env: AppEnv = {
      NODE_ENV: 'production',
      PORT: 10000,
      MONGODB_URI: mongoUri,
      SESSION_SECRET: process.env.SESSION_SECRET,
      CLIENT_URL: PROD_ORIGIN,
    };
    app = createApp({ env, mongoUri, enableRateLimit: false, clientDistPath: tempDist });
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
    if (tempDist) fs.rmSync(tempDist, { recursive: true, force: true });
  });

  it('serves SPA index.html with no-cache on React Router routes after browser refresh', async () => {
    for (const route of ['/', '/dashboard', '/subjects/import', '/rooms/demo-room', '/login']) {
      const res = await request(app).get(route).expect(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.headers['cache-control']).toBe('no-cache');
      expect(res.text).toContain('SPA_OK');
    }
  });

  it('serves hashed assets with immutable caching and returns 404 for missing static assets', async () => {
    const assetRes = await request(app).get('/assets/app-abc123.js').expect(200);
    expect(assetRes.headers['cache-control']).toContain('immutable');
    expect(assetRes.text).toContain('asset');

    await request(app).get('/assets/does-not-exist.js').expect(404);
  });

  it('preserves JSON 404 for unknown /api routes instead of falling back to SPA HTML', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.body.error?.code).toBe('NOT_FOUND');
  });

  it('sets Secure + HttpOnly + SameSite=Lax cookies behind HTTPS reverse proxy and enforces same-origin CSRF', async () => {
    const csrfRes = await request(app)
      .get('/api/auth/csrf')
      .set('X-Forwarded-Proto', 'https')
      .expect(200);

    const rawSetCookies = csrfRes.headers['set-cookie'];
    const setCookies = Array.isArray(rawSetCookies)
      ? rawSetCookies
      : typeof rawSetCookies === 'string'
        ? [rawSetCookies]
        : [];
    const csrfCookie = setCookies.find((c) => c.startsWith('studyos.csrf='));
    expect(csrfCookie).toBeDefined();
    expect(csrfCookie).toContain('Secure');
    expect(csrfCookie).toContain('SameSite=Lax');

    const csrfToken = csrfRes.body.csrfToken as string;
    const cookieHeader = `studyos.csrf=${csrfToken}`;

    // Cross-origin state-changing request must be rejected
    const badOrigin = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://attacker.example')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Eve', email: 'eve@example.com', password: 'StrongPassword123' })
      .expect(403);
    expect(badOrigin.body.error?.code).toBe('CSRF_ORIGIN_MISMATCH');

    // Same-origin registration behind HTTPS proxy must succeed and issue Secure HttpOnly session cookie
    const okReg = await request(app)
      .post('/api/auth/register')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', PROD_ORIGIN)
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Alice Prod', email: 'alice-prod@example.com', password: 'StrongPassword123' })
      .expect(201);

    const rawRegCookies = okReg.headers['set-cookie'];
    const regCookies = Array.isArray(rawRegCookies)
      ? rawRegCookies
      : typeof rawRegCookies === 'string'
        ? [rawRegCookies]
        : [];
    const sidCookie = regCookies.find((c) => c.startsWith('studyos.sid='));
    expect(sidCookie).toBeDefined();
    expect(sidCookie).toContain('HttpOnly');
    expect(sidCookie).toContain('Secure');
    expect(sidCookie).toContain('SameSite=Lax');

    const regCsrfToken = okReg.body.csrfToken as string;
    const authCookieHeader = [
      sidCookie!.split(';')[0],
      `studyos.csrf=${regCsrfToken}`,
    ].join('; ');

    // Unauthenticated API request returns JSON 401 (never SPA HTML)
    const unauthMe = await request(app).get('/api/auth/me').expect(401);
    expect(unauthMe.headers['content-type']).toContain('application/json');

    // Simulating browser refresh on nested route preserves SPA and session authentication
    const nestedRefresh = await request(app)
      .get('/subjects/import')
      .set('X-Forwarded-Proto', 'https')
      .set('Cookie', authCookieHeader)
      .expect(200);
    expect(nestedRefresh.headers['content-type']).toContain('text/html');
    expect(nestedRefresh.text).toContain('SPA_OK');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('X-Forwarded-Proto', 'https')
      .set('Cookie', authCookieHeader)
      .expect(200);
    expect(meRes.body.user?.email).toBe('alice-prod@example.com');
    expect(meRes.body.user?.passwordHash).toBeUndefined();

    // Logout clears MongoDB-backed session and subsequent /api/auth/me returns 401
    await request(app)
      .post('/api/auth/logout')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', PROD_ORIGIN)
      .set('Cookie', authCookieHeader)
      .set('X-CSRF-Token', regCsrfToken)
      .expect(200);

    await request(app)
      .get('/api/auth/me')
      .set('X-Forwarded-Proto', 'https')
      .set('Cookie', authCookieHeader)
      .expect(401);

    // Health check passes
    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.database.status).toBe('connected');
  });
});
