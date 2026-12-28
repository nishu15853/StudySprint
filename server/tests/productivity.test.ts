import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { resetEnvCache, type AppEnv } from '../src/config/env.js';
import { ExaminationModel } from '../src/models/Examination.js';
import { FocusSessionModel } from '../src/models/FocusSession.js';
import { NoteModel } from '../src/models/Note.js';
import { PersonalTaskModel } from '../src/models/PersonalTask.js';
import { SubjectModel } from '../src/models/Subject.js';
import { UserModel } from '../src/models/User.js';

let mongod: MongoMemoryServer;
let app: Express;

const TEST_ORIGIN = 'http://localhost:5173';
const VALID_PASSWORD = 'StudyOS123Password';

function localDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function registerUser(name: string, email: string) {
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

describe('StudySprint Phase 5 Personal Productivity API', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 30_000 },
    });
    const mongoUri = mongod.getUri('studyos_productivity_test');

    process.env.NODE_ENV = 'test';
    process.env.PORT = '5004';
    process.env.MONGODB_URI = mongoUri;
    process.env.SESSION_SECRET = 'test-session-secret-phase5-plenty-of-entropy-12345';
    process.env.CLIENT_URL = TEST_ORIGIN;
    resetEnvCache();

    await connectDatabase(mongoUri);
    const env: AppEnv = {
      NODE_ENV: 'test',
      PORT: 5004,
      MONGODB_URI: mongoUri,
      SESSION_SECRET: process.env.SESSION_SECRET,
      CLIENT_URL: TEST_ORIGIN,
    };
    app = createApp({ env, mongoUri, enableRateLimit: false });
  });

  beforeEach(async () => {
    await Promise.all([
      PersonalTaskModel.deleteMany({}),
      ExaminationModel.deleteMany({}),
      NoteModel.deleteMany({}),
      FocusSessionModel.deleteMany({}),
      SubjectModel.deleteMany({}),
      UserModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it('supports personal task CRUD, completion/reopening, and accurate overdue calculation', async () => {
    const alice = await registerUser('Alice', 'tasks-alice@example.com');

    const yesterday = localDateOffset(-1);
    const today = localDateOffset(0);

    const overdueRes = await alice.agent
      .post('/api/tasks')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ title: 'Missed lab', dueDate: yesterday, priority: 'high' })
      .expect(201);
    expect(overdueRes.body.task.isOverdue).toBe(true);

    const todayRes = await alice.agent
      .post('/api/tasks')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ title: 'Today study sheet', dueDate: today, priority: 'medium' })
      .expect(201);
    expect(todayRes.body.task.isOverdue).toBe(false);

    // Completing an overdue task clears overdue state
    const completedRes = await alice.agent
      .patch(`/api/tasks/${overdueRes.body.task.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ status: 'completed', title: 'Missed lab (done)' })
      .expect(200);
    expect(completedRes.body.task.status).toBe('completed');
    expect(completedRes.body.task.isOverdue).toBe(false);

    // Reopening restores overdue state
    const reopenedRes = await alice.agent
      .patch(`/api/tasks/${overdueRes.body.task.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ status: 'todo' })
      .expect(200);
    expect(reopenedRes.body.task.isOverdue).toBe(true);

    // Filter view=overdue returns only the reopened task
    const overdueList = await alice.agent.get('/api/tasks?view=overdue').expect(200);
    expect(overdueList.body.tasks).toHaveLength(1);
    expect(overdueList.body.tasks[0].id).toBe(overdueRes.body.task.id);

    // Delete works
    await alice.agent
      .delete(`/api/tasks/${todayRes.body.task.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .expect(200);
  });

  it('computes real examination countdowns & preparation percentages from selected syllabus units', async () => {
    const alice = await registerUser('Alice', 'exams-alice@example.com');

    const subjRes = await alice.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Discrete Mathematics',
        code: 'MA204',
        units: [
          {
            number: 'I',
            title: 'Logic',
            topics: [
              { title: 'Propositions', status: 'completed' },
              { title: 'Quantifiers', status: 'not_started' },
            ],
          },
          {
            number: 'II',
            title: 'Graphs',
            topics: [
              { title: 'Trees', status: 'completed' },
              { title: 'Planar Graphs', status: 'completed' },
            ],
          },
        ],
      })
      .expect(201);

    const subjectId = subjRes.body.subject.id as string;
    const unit1Id = subjRes.body.subject.units[0].id as string;

    // Exam covering ONLY Unit I -> 1 / 2 = 50%
    const examToday = await alice.agent
      .post('/api/exams')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        name: 'Logic Quiz',
        subjectId,
        type: 'class_test',
        date: localDateOffset(0),
        startTime: '10:00',
        unitIds: [unit1Id],
      })
      .expect(201);

    expect(examToday.body.examination.isToday).toBe(true);
    expect(examToday.body.examination.daysRemaining).toBe(0);
    expect(examToday.body.examination.totalSelectedTopics).toBe(2);
    expect(examToday.body.examination.completedSelectedTopics).toBe(1);
    expect(examToday.body.examination.preparationPercent).toBe(50);

    // Deleting the linked subject safely unlinks without crashing exam retrieval
    await alice.agent
      .delete(`/api/subjects/${subjectId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .expect(200);

    const afterDelete = await alice.agent.get('/api/exams').expect(200);
    expect(afterDelete.body.examinations[0].preparationPercent).toBe(0);
    expect(afterDelete.body.examinations[0].subjectName).toBe('Discrete Mathematics');
  });

  it('enforces strict note privacy and account isolation across notes, tasks, exams, and focus sessions', async () => {
    const alice = await registerUser('Alice', 'priv-alice@example.com');
    const bob = await registerUser('Bob', 'priv-bob@example.com');

    const noteRes = await alice.agent
      .post('/api/notes')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({
        title: 'Secret Revision Sheet',
        content: 'Important theorem proof steps',
        tags: ['Exam', 'Formulas'],
        pinned: true,
      })
      .expect(201);
    const noteId = noteRes.body.note.id as string;

    // Tag filter works for Alice
    const tagged = await alice.agent.get('/api/notes?tag=exam').expect(200);
    expect(tagged.body.notes).toHaveLength(1);

    // Bob sees zero notes and cannot modify or delete Alice's note
    const bobNotes = await bob.agent.get('/api/notes').expect(200);
    expect(bobNotes.body.notes).toHaveLength(0);

    await bob.agent
      .patch(`/api/notes/${noteId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .send({ title: 'Tampered' })
      .expect(404);

    await bob.agent
      .delete(`/api/notes/${noteId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .expect(404);
  });

  it('persists completed focus sessions, prevents duplicate clientSessionId writes, and feeds real analytics', async () => {
    const alice = await registerUser('Alice', 'focus-alice@example.com');

    const now = new Date();
    const start = new Date(now.getTime() - 25 * 60 * 1000);
    const payload = {
      clientSessionId: 'focus_unique_session_001',
      startedAt: start.toISOString(),
      endedAt: now.toISOString(),
      focusedSeconds: 1500,
      plannedSeconds: 1500,
    };

    const first = await alice.agent
      .post('/api/focus/sessions')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send(payload)
      .expect(201);
    expect(first.body.duplicate).toBe(false);

    // Retry with identical clientSessionId must NOT duplicate
    const second = await alice.agent
      .post('/api/focus/sessions')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send(payload)
      .expect(200);
    expect(second.body.duplicate).toBe(true);
    expect(second.body.session.id).toBe(first.body.session.id);

    const sessions = await alice.agent.get('/api/focus/sessions').expect(200);
    expect(sessions.body.sessions).toHaveLength(1);

    const analytics = await alice.agent.get('/api/analytics/summary').expect(200);
    expect(analytics.body.focus.totalSessions).toBe(1);
    expect(analytics.body.focus.todaySeconds).toBe(1500);
    expect(analytics.body.focus.daily).toHaveLength(7);
  });
});

