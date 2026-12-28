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

const TEST_ORIGIN = 'http://localhost:5173';
const VALID_PASSWORD = 'StudyOS123Password';

async function getCsrf(agent: ReturnType<typeof request.agent>): Promise<string> {
  const res = await agent.get('/api/auth/csrf').expect(200);
  return res.body.csrfToken as string;
}

function extractSessionCookieId(setCookieHeader: string[] | string | undefined): string | null {
  if (!setCookieHeader) return null;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const match = cookies
    .find((cookie) => cookie.startsWith('studyos.sid='))
    ?.match(/studyos\.sid=([^;]+)/);
  return match ? match[1] : null;
}

describe('StudySprint Authentication & Profile API', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 30_000,
      },
    });
    const mongoUri = mongod.getUri('studyos_test');

    process.env.NODE_ENV = 'test';
    process.env.PORT = '5001';
    process.env.MONGODB_URI = mongoUri;
    process.env.SESSION_SECRET = 'test-session-secret-with-plenty-of-length-123456';
    process.env.CLIENT_URL = TEST_ORIGIN;
    resetEnvCache();

    await connectDatabase(mongoUri);

    const env: AppEnv = {
      NODE_ENV: 'test',
      PORT: 5001,
      MONGODB_URI: mongoUri,
      SESSION_SECRET: process.env.SESSION_SECRET,
      CLIENT_URL: TEST_ORIGIN,
    };
    app = createApp({ env, mongoUri, enableRateLimit: false });
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('reports healthy database connection on GET /api/health without leaking credentials', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database.status).toBe('connected');
    expect(JSON.stringify(res.body)).not.toContain('mongodb://');
    expect(JSON.stringify(res.body)).not.toContain('SESSION_SECRET');
  });

  it('registers a new user, hashes password with Argon2id, sets HttpOnly cookie, and hides passwordHash', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const res = await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Aarav Verma',
        email: '  Aarav@University.EDU ',
        password: VALID_PASSWORD,
      })
      .expect(201);

    expect(res.body.user).toMatchObject({
      name: 'Aarav Verma',
      email: 'aarav@university.edu',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.csrfToken).toBeTruthy();

    const rawCookies = res.headers['set-cookie'] as string | string[] | undefined;
    const cookies = rawCookies ? (Array.isArray(rawCookies) ? rawCookies : [rawCookies]) : [];
    expect(cookies.some((c) => c.startsWith('studyos.sid=') && c.includes('HttpOnly'))).toBe(true);

    const stored = await UserModel.findOne({ email: 'aarav@university.edu' }).select('+passwordHash');
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).toMatch(/^\$argon2id\$/);
    expect(stored?.passwordHash).not.toBe(VALID_PASSWORD);
  });

  it('rejects duplicate email registration with 409', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'First User', email: 'dup@example.com', password: VALID_PASSWORD })
      .expect(201);

    const agent2 = request.agent(app);
    const csrf2 = await getCsrf(agent2);
    const res = await agent2
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf2)
      .send({ name: 'Second User', email: 'DUP@example.com', password: VALID_PASSWORD })
      .expect(409);

    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects invalid email addresses with 400', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const res = await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Bad Email', email: 'not-an-email', password: VALID_PASSWORD })
      .expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fieldErrors.email).toBeDefined();
  });

  it('enforces password validation rules on registration', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Short Pw', email: 'short@example.com', password: 'abc' })
      .expect(400);

    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'No Upper', email: 'noupper@example.com', password: 'password123' })
      .expect(400);

    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'No Digit', email: 'nodigit@example.com', password: 'PasswordOnly' })
      .expect(400);
  });

  it('logs in with valid credentials, regenerates session ID, and restores session on /api/auth/me', async () => {
    const registerAgent = request.agent(app);
    const regCsrf = await getCsrf(registerAgent);

    await registerAgent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', regCsrf)
      .send({ name: 'Maya Patel', email: 'maya@example.com', password: VALID_PASSWORD })
      .expect(201);

    const loginAgent = request.agent(app);
    const preLoginCsrf = await getCsrf(loginAgent);

    const loginRes = await loginAgent
      .post('/api/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', preLoginCsrf)
      .send({ email: 'maya@example.com', password: VALID_PASSWORD })
      .expect(200);

    const loginSid = extractSessionCookieId(loginRes.headers['set-cookie']);
    expect(loginSid).toBeTruthy();
    expect(loginRes.body.user.email).toBe('maya@example.com');
    expect(loginRes.body.csrfToken).not.toBe(preLoginCsrf);

    // Session restoration
    const meRes = await loginAgent.get('/api/auth/me').expect(200);
    expect(meRes.body.user.name).toBe('Maya Patel');
    expect(meRes.body.user.passwordHash).toBeUndefined();
  });

  it('rejects incorrect passwords with 401 and generic error message', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Rohan Das', email: 'rohan@example.com', password: VALID_PASSWORD })
      .expect(201);

    const loginAgent = request.agent(app);
    const loginCsrf = await getCsrf(loginAgent);

    const res = await loginAgent
      .post('/api/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', loginCsrf)
      .send({ email: 'rohan@example.com', password: 'WrongPassword123' })
      .expect(401);

    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects unauthorized access to protected endpoints', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/users/profile').expect(401);

    const agent = request.agent(app);
    const csrf = await getCsrf(agent);
    await agent
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Ghost' })
      .expect(401);
  });

  it('destroys session and invalidates subsequent protected requests on logout', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const regRes = await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Kabir Sen', email: 'kabir@example.com', password: VALID_PASSWORD })
      .expect(201);

    await agent.get('/api/auth/me').expect(200);

    await agent
      .post('/api/auth/logout')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', regRes.body.csrfToken)
      .expect(200);

    await agent.get('/api/auth/me').expect(401);
    await agent.get('/api/users/profile').expect(401);
  });

  it('updates allowed profile fields and rejects unauthorized fields', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const regRes = await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Nisha Rao', email: 'nisha@example.com', password: VALID_PASSWORD })
      .expect(201);

    const sessionCsrf = regRes.body.csrfToken as string;

    const patchRes = await agent
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', sessionCsrf)
      .send({
        name: 'Nisha Rao K.',
        university: 'IIT Delhi',
        course: 'B.Tech CSE',
        semester: 'Semester 5',
      })
      .expect(200);

    expect(patchRes.body.user).toMatchObject({
      name: 'Nisha Rao K.',
      email: 'nisha@example.com',
      university: 'IIT Delhi',
      course: 'B.Tech CSE',
      semester: 'Semester 5',
    });

    // Reject attempts to overwrite unauthorized fields via strict Zod schema
    await agent
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', sessionCsrf)
      .send({ email: 'hacked@example.com' })
      .expect(400);

    await agent
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', sessionCsrf)
      .send({ passwordHash: 'fakehash' })
      .expect(400);
  });

  it('isolates profile reads and updates between two separate authenticated accounts', async () => {
    const agentA = request.agent(app);
    const csrfA = await getCsrf(agentA);
    const regA = await agentA
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfA)
      .send({ name: 'Alice Student', email: 'alice@example.com', password: VALID_PASSWORD })
      .expect(201);

    const agentB = request.agent(app);
    const csrfB = await getCsrf(agentB);
    const regB = await agentB
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfB)
      .send({ name: 'Bob Student', email: 'bob@example.com', password: VALID_PASSWORD })
      .expect(201);

    await agentA
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', regA.body.csrfToken)
      .send({ university: 'University A' })
      .expect(200);

    const profileA = await agentA.get('/api/users/profile').expect(200);
    const profileB = await agentB.get('/api/users/profile').expect(200);

    expect(profileA.body.user.email).toBe('alice@example.com');
    expect(profileA.body.user.university).toBe('University A');
    expect(profileB.body.user.email).toBe('bob@example.com');
    expect(profileB.body.user.university).toBeUndefined();

    // Using Alice's CSRF token on Bob's session must fail
    await agentB
      .patch('/api/users/profile')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', regA.body.csrfToken)
      .send({ name: 'Tampered' })
      .expect(403);

    // Bob's profile stays intact
    const verifyB = await agentB.get('/api/users/profile').expect(200);
    expect(verifyB.body.user.name).toBe('Bob Student');
    expect(regB.body.user.id).not.toBe(regA.body.user.id);
  });

  it('enforces CSRF protection on state-changing requests (missing token, bad token, bad origin)', async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    // Missing CSRF token
    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .send({ name: 'No CSRF', email: 'nocsrf@example.com', password: VALID_PASSWORD })
      .expect(403);

    // Wrong CSRF token
    await agent
      .post('/api/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', 'invalid-csrf-token-value')
      .send({ name: 'Bad CSRF', email: 'badcsrf@example.com', password: VALID_PASSWORD })
      .expect(403);

    // Disallowed Origin even with valid CSRF token
    await agent
      .post('/api/auth/register')
      .set('Origin', 'https://evil.example.com')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Bad Origin', email: 'badorigin@example.com', password: VALID_PASSWORD })
      .expect(403);
  });
});
