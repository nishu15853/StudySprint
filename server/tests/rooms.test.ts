import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { resetEnvCache, type AppEnv } from '../src/config/env.js';
import { MemberTopicProgressModel } from '../src/models/MemberTopicProgress.js';
import { RoomActivityModel } from '../src/models/RoomActivity.js';
import { RoomMembershipModel } from '../src/models/RoomMembership.js';
import { SharedResourceModel } from '../src/models/SharedResource.js';
import { SharedSyllabusModel } from '../src/models/SharedSyllabus.js';
import { SharedTaskModel } from '../src/models/SharedTask.js';
import { StudyRoomModel } from '../src/models/StudyRoom.js';
import { SubjectModel } from '../src/models/Subject.js';
import { UserModel } from '../src/models/User.js';

let mongod: MongoMemoryServer;
let app: Express;

const TEST_ORIGIN = 'http://localhost:5173';
const VALID_PASSWORD = 'StudyOS123Password';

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
    user: regRes.body.user as { id: string; name: string; email: string },
    csrfToken: regRes.body.csrfToken as string,
  };
}

describe('StudySprint Collaborative Study Rooms API (3-account isolation)', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 30_000 },
    });
    const mongoUri = mongod.getUri('studyos_rooms_test');

    process.env.NODE_ENV = 'test';
    process.env.PORT = '5003';
    process.env.MONGODB_URI = mongoUri;
    process.env.SESSION_SECRET = 'test-session-secret-rooms-plenty-of-entropy-123456';
    process.env.CLIENT_URL = TEST_ORIGIN;
    resetEnvCache();

    await connectDatabase(mongoUri);
    const env: AppEnv = {
      NODE_ENV: 'test',
      PORT: 5003,
      MONGODB_URI: mongoUri,
      SESSION_SECRET: process.env.SESSION_SECRET,
      CLIENT_URL: TEST_ORIGIN,
    };
    app = createApp({ env, mongoUri, enableRateLimit: false });
  });

  beforeEach(async () => {
    await Promise.all([
      RoomActivityModel.deleteMany({}),
      SharedResourceModel.deleteMany({}),
      SharedTaskModel.deleteMany({}),
      MemberTopicProgressModel.deleteMany({}),
      SharedSyllabusModel.deleteMany({}),
      RoomMembershipModel.deleteMany({}),
      StudyRoomModel.deleteMany({}),
      SubjectModel.deleteMany({}),
      UserModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it('rejects unauthenticated access to study room endpoints', async () => {
    await request(app).get('/api/rooms').expect(401);
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf').expect(200);
    await agent
      .post('/api/rooms')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ name: 'Unauthorized Room' })
      .expect(401);
  });

  it('runs full end-to-end flow: create, invite/join, duplicate prevention, regenerate code, assign & complete task, resources, syllabus copy & member isolation', async () => {
    const owner = await registerUser('Alice Owner', 'alice-owner@example.com');
    const member = await registerUser('Bob Member', 'bob-member@example.com');
    const outsider = await registerUser('Charlie Outsider', 'charlie-outsider@example.com');

    // 1. Create room (Alice becomes OWNER)
    const createRes = await owner.agent
      .post('/api/rooms')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({
        name: 'Discrete Math Prep',
        description: 'Weekly problem-solving group',
        subject: 'Discrete Mathematics',
        semester: 'Semester 4',
      })
      .expect(201);

    const roomId = createRes.body.room.id as string;
    const initialInviteCode = createRes.body.room.inviteCode as string;
    expect(createRes.body.room.userRole).toBe('OWNER');
    expect(initialInviteCode).toBeTruthy();

    // 2. Reject invalid invite code
    await member.agent
      .post('/api/rooms/join')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ inviteCode: 'WRONGCODE' })
      .expect(404);

    // 3. Bob joins with valid invite code
    const joinRes = await member.agent
      .post('/api/rooms/join')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ inviteCode: initialInviteCode })
      .expect(200);
    expect(joinRes.body.room.userRole).toBe('MEMBER');

    // 4. Duplicate membership prevented
    await member.agent
      .post('/api/rooms/join')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ inviteCode: initialInviteCode })
      .expect(409);

    // 5. Invite code is NOT exposed to regular MEMBER
    const bobRoomView = await member.agent.get(`/api/rooms/${roomId}`).expect(200);
    expect(bobRoomView.body.room.inviteCode).toBeUndefined();

    // 6. Regenerating code invalidates previous code and logs NO code in activity
    const regenRes = await owner.agent
      .post(`/api/rooms/${roomId}/regenerate-code`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .expect(200);
    const newCode = regenRes.body.inviteCode as string;
    expect(newCode).not.toBe(initialInviteCode);

    await outsider.agent
      .post('/api/rooms/join')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', outsider.csrfToken)
      .send({ inviteCode: initialInviteCode })
      .expect(404);

    // 7. Non-member (Charlie) cannot view room, members, tasks, resources, syllabus, or activity
    await outsider.agent.get(`/api/rooms/${roomId}`).expect(404);
    await outsider.agent.get(`/api/rooms/${roomId}/members`).expect(404);
    await outsider.agent.get(`/api/rooms/${roomId}/tasks`).expect(404);
    await outsider.agent.get(`/api/rooms/${roomId}/resources`).expect(404);
    await outsider.agent.get(`/api/rooms/${roomId}/syllabus`).expect(404);
    await outsider.agent.get(`/api/rooms/${roomId}/activity`).expect(404);

    // 8. Owner-only permission enforcement for Member (Bob)
    await member.agent
      .patch(`/api/rooms/${roomId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ name: 'Hijacked Name' })
      .expect(403);
    await member.agent
      .post(`/api/rooms/${roomId}/regenerate-code`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .expect(403);
    await member.agent
      .post(`/api/rooms/${roomId}/tasks`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ title: 'Unauthorized task' })
      .expect(403);
    await member.agent
      .delete(`/api/rooms/${roomId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .expect(403);

    // 9. Owner creates task assigned to Bob; rejects assigning to non-member Charlie
    await owner.agent
      .post(`/api/rooms/${roomId}/tasks`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({ title: 'Invalid assign', assignedTo: outsider.user.id })
      .expect(400);

    const taskRes = await owner.agent
      .post(`/api/rooms/${roomId}/tasks`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({
        title: 'Solve Graph Theory PYQs',
        priority: 'high',
        assignedTo: member.user.id,
        relatedTopic: 'Eulerian Graphs',
      })
      .expect(201);
    const taskId = taskRes.body.task.id as string;

    // Bob can update status of his assigned task, but cannot edit title
    await member.agent
      .patch(`/api/rooms/${roomId}/tasks/${taskId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ title: 'Renamed' })
      .expect(403);

    const completedTask = await member.agent
      .patch(`/api/rooms/${roomId}/tasks/${taskId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ status: 'completed' })
      .expect(200);
    expect(completedTask.body.task.status).toBe('completed');

    // Persistence verified via GET
    const ownerRoomAfter = await owner.agent.get(`/api/rooms/${roomId}`).expect(200);
    expect(ownerRoomAfter.body.room.completedTasks).toBe(1);
    expect(ownerRoomAfter.body.room.progressPercent).toBe(100);

    // 10. Resource sharing validates http/https URLs
    await member.agent
      .post(`/api/rooms/${roomId}/resources`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ title: 'Unsafe', url: 'javascript:alert(1)', category: 'other' })
      .expect(400);

    const resAdded = await member.agent
      .post(`/api/rooms/${roomId}/resources`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({
        title: 'Graph Theory Playlist',
        url: 'https://www.youtube.com/watch?v=example',
        category: 'youtube',
      })
      .expect(201);
    expect(resAdded.body.resource.title).toBe('Graph Theory Playlist');

    // 11. Share personal syllabus copy (without leaking personal progress!)
    const subjRes = await owner.agent
      .post('/api/subjects')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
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
        ],
      })
      .expect(201);
    const personalSubjectId = subjRes.body.subject.id as string;

    const shareRes = await owner.agent
      .post(`/api/rooms/${roomId}/syllabus/share`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .send({ subjectId: personalSubjectId })
      .expect(201);

    // Personal 'completed' status was NOT copied into the room
    expect(shareRes.body.syllabus.myCompletedTopics).toBe(0);
    expect(shareRes.body.syllabus.groupProgressPercent).toBe(0);

    const sharedTopicId = shareRes.body.syllabus.units[0].topics[0].id as string;
    const sharedUnitId = shareRes.body.syllabus.units[0].id as string;

    // Bob completes the shared topic — group progress = 1 / (2 topics * 2 members) = 25%
    const bobProgress = await member.agent
      .patch(`/api/rooms/${roomId}/syllabus/topics/${sharedTopicId}/progress`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', member.csrfToken)
      .send({ status: 'completed' })
      .expect(200);
    expect(bobProgress.body.syllabus.myProgressPercent).toBe(50);
    expect(bobProgress.body.syllabus.groupProgressPercent).toBe(25);

    // Deleting a topic from shared syllabus does NOT modify Alice's personal subject
    await owner.agent
      .delete(`/api/rooms/${roomId}/syllabus/units/${sharedUnitId}/topics/${sharedTopicId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .expect(200);

    const personalCheck = await owner.agent.get(`/api/subjects/${personalSubjectId}`).expect(200);
    expect(personalCheck.body.subject.totalTopics).toBe(2);

    // 12. Verify activity feed does NOT contain invite codes
    const actRes = await owner.agent.get(`/api/rooms/${roomId}/activity`).expect(200);
    const actDump = JSON.stringify(actRes.body.activity);
    expect(actDump).not.toContain(initialInviteCode);
    expect(actDump).not.toContain(newCode);

    // 13. Owner removes Bob & Bob loses access immediately
    await owner.agent
      .delete(`/api/rooms/${roomId}/members/${member.user.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .expect(200);
    await member.agent.get(`/api/rooms/${roomId}`).expect(404);

    // 14. Owner deletes room and cascades cleanup
    await owner.agent
      .delete(`/api/rooms/${roomId}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', owner.csrfToken)
      .expect(200);
    await owner.agent.get(`/api/rooms/${roomId}`).expect(404);
    expect(await SharedTaskModel.countDocuments({ roomId })).toBe(0);
    expect(await RoomMembershipModel.countDocuments({ roomId })).toBe(0);
  });

  it('prevents cross-room resource/task isolation and blocks owner from leaving without deleting', async () => {
    const alice = await registerUser('Alice', 'cross-alice@example.com');
    const bob = await registerUser('Bob', 'cross-bob@example.com');

    const room1 = await alice.agent
      .post('/api/rooms')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ name: 'Room One' })
      .expect(201);
    const room2 = await bob.agent
      .post('/api/rooms')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .send({ name: 'Room Two' })
      .expect(201);

    const taskInRoom1 = await alice.agent
      .post(`/api/rooms/${room1.body.room.id}/tasks`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .send({ title: 'Room 1 Secret Task' })
      .expect(201);

    // Bob cannot delete Room 1's task through Room 2's URL
    await bob.agent
      .delete(`/api/rooms/${room2.body.room.id}/tasks/${taskInRoom1.body.task.id}`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', bob.csrfToken)
      .expect(404);

    // Owner cannot leave their own room directly
    await alice.agent
      .post(`/api/rooms/${room1.body.room.id}/leave`)
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', alice.csrfToken)
      .expect(400);
  });
});
