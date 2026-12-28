import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { resetEnvCache, type AppEnv } from '../src/config/env.js';
import { SubjectModel } from '../src/models/Subject.js';
import { UserModel } from '../src/models/User.js';

let mongod: MongoMemoryServer;
let app: Express;

const TEST_ORIGIN = 'http://localhost:5173';
const VALID_PASSWORD = 'StudyOS123Password';

async function registerAndLogin(name: string, email: string) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf').expect(200);
  const regRes = await agent
    .post('/api/auth/register')
    .set('Origin', TEST_ORIGIN)
    .set('X-CSRF-Token', csrfRes.body.csrfToken)
    .send({ name, email, password: VALID_PASSWORD })
    .expect(201);
  return {
    agent,
    user: regRes.body.user as { id: string; email: string },
    csrfToken: regRes.body.csrfToken as string,
  };
}

describe('StudySprint Subjects & Syllabus API', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 30_000,
      },
    });
    const mongoUri = mongod.getUri('studyos_subjects_test');

    process.env.NODE_ENV = 'test';
    process.env.PORT = '5002';
    process.env.MONGODB_URI = mongoUri;
    process.env.SESSION_SECRET = 'test-session-secret-subjects-plenty-of-entropy-12345';
    process.env.CLIENT_URL = TEST_ORIGIN;
    resetEnvCache();

    await connectDatabase(mongoUri);

    const env: AppEnv = {
      NODE_ENV: 'test',
      PORT: 5002,
      MONGODB_URI: mongoUri,
      SESSION_SECRET: process.env.SESSION_SECRET,
      CLIENT_URL: TEST_ORIGIN,
    };
    app = createApp({ env, mongoUri, enableRateLimit: false });
  });

  beforeEach(async () => {
    await SubjectModel.deleteMany({});
    await UserModel.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('rejects unauthorized access to all subject endpoints', async () => {
    await request(app).get('/api/subjects').expect(401);
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf').expect(200);
    await agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ name: 'Unauthorized Subject' })
      .expect(401);
  });

  it('enforces CSRF protection on subject mutations', async () => {
    const alice = await registerAndLogin('Alice', 'alice-csrf@example.com');
    await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .send({ name: 'No CSRF Subject' })
      .expect(403);
  });

  it('creates a subject with units & topics, computes progress safely, supports zero topics, and persists updates', async () => {
    const alice = await registerAndLogin('Alice', 'alice@example.com');

    // Zero-topic subject reports 0% progress safely
    const emptyRes = await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Operating Systems',
        code: 'CS305',
        semester: 'Semester 5',
        color: '#10B981',
      })
      .expect(201);

    expect(emptyRes.body.subject.totalTopics).toBe(0);
    expect(emptyRes.body.subject.completedTopics).toBe(0);
    expect(emptyRes.body.subject.progressPercent).toBe(0);

    // Subject with units & topics
    const createRes = await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Discrete Mathematics',
        code: 'MA204',
        semester: 'Semester 4',
        color: '#6C5CE7',
        units: [
          {
            number: 'I',
            title: 'Mathematical Logic',
            topics: [
              { title: 'Propositions' },
              { title: 'Truth Tables' },
              { title: 'Implication' },
              { title: 'Equivalence' },
            ],
          },
        ],
      })
      .expect(201);

    const subject = createRes.body.subject;
    const unitId = subject.units[0].id as string;
    const firstTopicId = subject.units[0].topics[0].id as string;
    const secondTopicId = subject.units[0].topics[1].id as string;

    expect(subject.totalTopics).toBe(4);
    expect(subject.progressPercent).toBe(0);

    // Update topic status to completed & verify 25% progress
    const patchTopicRes = await alice.agent
      .patch(`/api/subjects/${subject.id}/units/${unitId}/topics/${firstTopicId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ status: 'completed' })
      .expect(200);

    expect(patchTopicRes.body.subject.completedTopics).toBe(1);
    expect(patchTopicRes.body.subject.progressPercent).toBe(25);

    // Update second topic to needs_revision & verify persistence on GET
    await alice.agent
      .patch(`/api/subjects/${subject.id}/units/${unitId}/topics/${secondTopicId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ status: 'needs_revision' })
      .expect(200);

    const fetched = await alice.agent.get(`/api/subjects/${subject.id}`).expect(200);
    expect(fetched.body.subject.units[0].topics[0].status).toBe('completed');
    expect(fetched.body.subject.units[0].topics[1].status).toBe('needs_revision');
    expect(fetched.body.subject.progressPercent).toBe(25);

    // Reorder topics
    const reversedIds = subject.units[0].topics.map((t: { id: string }) => t.id).reverse();
    const reorderRes = await alice.agent
      .patch(`/api/subjects/${subject.id}/units/${unitId}/reorder-topics`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ topicIds: reversedIds })
      .expect(200);
    expect(reorderRes.body.subject.units[0].topics[0].id).toBe(reversedIds[0]);

    // Filter & search
    const bySemester = await alice.agent.get('/api/subjects?semester=Semester%204').expect(200);
    expect(bySemester.body.subjects).toHaveLength(1);
    expect(bySemester.body.subjects[0].code).toBe('MA204');

    const bySearch = await alice.agent.get('/api/subjects?search=Operating').expect(200);
    expect(bySearch.body.subjects).toHaveLength(1);
    expect(bySearch.body.subjects[0].code).toBe('CS305');

    // Delete subject
    await alice.agent
      .delete(`/api/subjects/${subject.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .expect(200);

    await alice.agent.get(`/api/subjects/${subject.id}`).expect(404);
  });

  it('prevents duplicate imports by default and allows explicit override', async () => {
    const alice = await registerAndLogin('Alice', 'dup-import@example.com');

    await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ name: 'Discrete Mathematics', code: 'MA204', semester: 'Semester 4' })
      .expect(201);

    const dupRes = await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ name: 'Discrete Mathematics', code: 'MA204', semester: 'Semester 4' })
      .expect(409);

    expect(dupRes.body.error.code).toBe('DUPLICATE_SUBJECT');

    // Explicit allowDuplicate succeeds
    await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Discrete Mathematics',
        code: 'MA204',
        semester: 'Semester 4',
        allowDuplicate: true,
      })
      .expect(201);
  });

  it('enforces strict account isolation on subjects, units, and topics', async () => {
    const alice = await registerAndLogin('Alice', 'iso-alice@example.com');
    const bob = await registerAndLogin('Bob', 'iso-bob@example.com');

    const created = await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Alice Private Algorithms',
        code: 'CS301',
        units: [
          {
            number: '1',
            title: 'Dynamic Programming',
            topics: [{ title: 'Knapsack' }],
          },
        ],
      })
      .expect(201);

    const subjectId = created.body.subject.id as string;
    const unitId = created.body.subject.units[0].id as string;
    const topicId = created.body.subject.units[0].topics[0].id as string;

    // Bob sees an empty list
    const bobList = await bob.agent.get('/api/subjects').expect(200);
    expect(bobList.body.subjects).toHaveLength(0);

    // Bob cannot view, update, mutate topics, or delete Alice's subject
    await bob.agent.get(`/api/subjects/${subjectId}`).expect(404);

    await bob.agent
      .patch(`/api/subjects/${subjectId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .send({ name: 'Hijacked' })
      .expect(404);

    await bob.agent
      .patch(`/api/subjects/${subjectId}/units/${unitId}/topics/${topicId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .send({ status: 'completed' })
      .expect(404);

    await bob.agent
      .delete(`/api/subjects/${subjectId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .expect(404);

    // Alice's subject remains completely untouched
    const aliceCheck = await alice.agent.get(`/api/subjects/${subjectId}`).expect(200);
    expect(aliceCheck.body.subject.name).toBe('Alice Private Algorithms');
    expect(aliceCheck.body.subject.units[0].topics[0].status).toBe('not_started');
  });

  it('supports bulk multi-subject import with conflict detection, skip, copy, and replace preserving completed topics', async () => {
    const alice = await registerAndLogin('Alice', 'bulk-import@example.com');

    // Initial import of 2 subjects with full hierarchical metadata
    const initialRes = await alice.agent
      .post('/api/subjects/import')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        subjects: [
          {
            clientId: 's1',
            name: 'Systems Architecture',
            code: 'CS 201',
            semester: 'IV',
            university: 'Demo Univ',
            degree: 'B.Tech CSE',
            courseCategory: 'DCC',
            ltp: '3-0-2',
            credits: 4,
            totalHours: 42,
            units: [
              {
                number: '1',
                title: 'Digital Logic',
                hours: 12,
                sourcePage: 1,
                topics: [
                  {
                    title: 'Logic gates',
                    originalDescription: 'Boolean algebra, universal gates, flip-flops.',
                    subtopics: ['Boolean algebra', 'universal gates', 'flip-flops'],
                    sourcePage: 1,
                  },
                  { title: 'Data representation' },
                ],
              },
            ],
          },
          {
            clientId: 's2',
            name: 'Ethics',
            code: 'HS 204',
            semester: 'IV',
            credits: 2,
            totalHours: 35,
            units: [{ number: '1', title: 'Foundations', hours: 8, topics: [{ title: 'Values' }] }],
          },
        ],
      })
      .expect(200);

    expect(initialRes.body.summary).toEqual({
      created: 2,
      replaced: 0,
      skipped: 0,
      conflicts: 0,
      errors: 0,
    });

    const sysSubj = initialRes.body.results[0].subject;
    expect(sysSubj.credits).toBe(4);
    expect(sysSubj.totalHours).toBe(42);
    expect(sysSubj.units[0].hours).toBe(12);
    expect(sysSubj.units[0].topics[0].originalDescription).toContain('Boolean algebra');
    expect(sysSubj.units[0].topics[0].subtopicItems).toHaveLength(3);

    // Mark "Logic gates" as completed
    await alice.agent
      .patch(
        `/api/subjects/${sysSubj.id}/units/${sysSubj.units[0].id}/topics/${sysSubj.units[0].topics[0].id}`,
      )
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ status: 'completed' })
      .expect(200);

    // Re-importing without resolution flags conflict (does NOT overwrite)
    const conflictRes = await alice.agent
      .post('/api/subjects/import')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        subjects: [
          { clientId: 's1', name: 'Systems Architecture', code: 'CS 201', semester: 'IV', units: [] },
        ],
      })
      .expect(200);

    expect(conflictRes.body.summary.conflicts).toBe(1);
    expect(conflictRes.body.results[0].existingSubject.completedTopics).toBe(1);

    // Resolve with skip -> keeps untouched
    const skipRes = await alice.agent
      .post('/api/subjects/import')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        subjects: [
          {
            clientId: 's1',
            name: 'Systems Architecture',
            code: 'CS 201',
            semester: 'IV',
            resolution: 'skip',
            units: [],
          },
        ],
      })
      .expect(200);
    expect(skipRes.body.summary.skipped).toBe(1);

    // Resolve with replace -> updates content AND preserves completed topic status!
    const replaceRes = await alice.agent
      .post('/api/subjects/import')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        subjects: [
          {
            clientId: 's1',
            name: 'Systems Architecture',
            code: 'CS 201',
            semester: 'IV',
            resolution: 'replace',
            replaceSubjectId: sysSubj.id,
            credits: 4,
            totalHours: 45,
            units: [
              {
                number: '1',
                title: 'Digital Logic Updated',
                hours: 15,
                topics: [{ title: 'Logic gates' }, { title: 'New Topic' }],
              },
            ],
          },
        ],
      })
      .expect(200);

    expect(replaceRes.body.summary.replaced).toBe(1);
    expect(replaceRes.body.results[0].preservedCompletedTopics).toBe(1);
    const replaced = replaceRes.body.results[0].subject;
    expect(replaced.id).toBe(sysSubj.id);
    expect(replaced.units[0].topics[0].status).toBe('completed');
    expect(replaced.units[0].topics[1].status).toBe('not_started');

    // Resolve with copy -> creates separate record
    const copyRes = await alice.agent
      .post('/api/subjects/import')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        subjects: [
          {
            clientId: 's2-copy',
            name: 'Ethics',
            code: 'HS 204',
            semester: 'IV',
            resolution: 'copy',
            units: [],
          },
        ],
      })
      .expect(200);
    expect(copyRes.body.summary.created).toBe(1);
    const allSubjects = await alice.agent.get('/api/subjects').expect(200);
    expect(allSubjects.body.subjects).toHaveLength(3);
  });
});
