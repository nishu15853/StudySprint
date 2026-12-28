import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MemberTopicProgressModel } from '../models/MemberTopicProgress.js';
import { RoomActivityModel, type RoomActivityDocument } from '../models/RoomActivity.js';
import { RoomMembershipModel, type RoomMembershipDocument } from '../models/RoomMembership.js';
import { SharedResourceModel, type SharedResourceDocument } from '../models/SharedResource.js';
import {
  SharedSyllabusModel,
  type SharedSyllabusDocument,
  type SharedUnitSubdoc,
} from '../models/SharedSyllabus.js';
import { SharedTaskModel, type SharedTaskDocument } from '../models/SharedTask.js';
import { StudyRoomModel, type StudyRoomDocument } from '../models/StudyRoom.js';
import { SubjectModel } from '../models/Subject.js';
import { UserModel } from '../models/User.js';
import type {
  CollaborativeDashboardDTO,
  MemberDTO,
  RoomActivityDTO,
  RoomDetailDTO,
  RoomSummaryDTO,
  SharedResourceDTO,
  SharedSyllabusViewDTO,
  SharedTaskDTO,
  SharedUnitViewDTO,
  TopicStatus,
} from '../types/room.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateResourceInput,
  CreateRoomInput,
  CreateSharedTaskInput,
  MemberProgressUpdateInput,
  SharedTopicCreateInput,
  SharedTopicUpdateInput,
  SharedUnitCreateInput,
  SharedUnitUpdateInput,
  UpdateRoomInput,
  UpdateSharedTaskInput,
} from '../validators/roomValidator.js';

const INVITE_CODE_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateInviteCode(): string {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return code;
}

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateInviteCode();
    const exists = await StudyRoomModel.exists({ inviteCode: candidate });
    if (!exists) return candidate;
  }
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

function assertObjectId(id: string, message = 'Resource not found.'): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, message, 'NOT_FOUND');
  }
}

function isTaskOverdue(task: Pick<SharedTaskDocument, 'status' | 'dueDate'>): boolean {
  if (!task.dueDate || task.status === 'completed') return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return task.dueDate.getTime() < startOfToday;
}

async function getActorName(userId: string): Promise<string> {
  const user = await UserModel.findById(userId).select('name').lean();
  return user?.name ?? 'Member';
}

async function recordActivity(
  roomId: string | mongoose.Types.ObjectId,
  actorId: string,
  action: string,
  message: string,
): Promise<void> {
  const actorName = await getActorName(actorId);
  await RoomActivityModel.create({
    roomId,
    actorId: new mongoose.Types.ObjectId(actorId),
    actorName,
    action,
    message,
  });
}

async function requireMembership(
  roomId: string,
  userId: string,
): Promise<{ room: StudyRoomDocument; membership: RoomMembershipDocument }> {
  assertObjectId(roomId, 'Study room not found.');
  const [room, membership] = await Promise.all([
    StudyRoomModel.findById(roomId),
    RoomMembershipModel.findOne({ roomId, userId }),
  ]);

  if (!room || !membership) {
    // Same 404 for missing rooms and non-members so private room existence is never leaked
    throw new AppError(404, 'Study room not found or access denied.', 'ROOM_NOT_FOUND');
  }
  return { room, membership };
}

async function requireOwner(
  roomId: string,
  userId: string,
): Promise<{ room: StudyRoomDocument; membership: RoomMembershipDocument }> {
  const result = await requireMembership(roomId, userId);
  if (result.membership.role !== 'OWNER') {
    throw new AppError(403, 'Only the room owner can perform this action.', 'OWNER_REQUIRED');
  }
  return result;
}

function mapActivity(act: RoomActivityDocument, roomName?: string): RoomActivityDTO {
  return {
    id: act._id.toString(),
    roomId: act.roomId.toString(),
    ...(roomName ? { roomName } : {}),
    actorName: act.actorName,
    action: act.action,
    message: act.message,
    createdAt: act.createdAt.toISOString(),
  };
}

async function buildUserNameMap(ids: Array<string | mongoose.Types.ObjectId | null | undefined>): Promise<Map<string, string>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string | mongoose.Types.ObjectId => Boolean(id)).map((id) => id.toString())),
  );
  if (uniqueIds.length === 0) return new Map();
  const users = await UserModel.find({ _id: { $in: uniqueIds } }).select('name').lean();
  const map = new Map<string, string>();
  for (const u of users) {
    map.set(u._id.toString(), u.name);
  }
  return map;
}

function mapTask(
  task: SharedTaskDocument,
  userNames: Map<string, string>,
  roomName?: string,
): SharedTaskDTO {
  const createdById = task.createdBy.toString();
  const assignedToId = task.assignedTo ? task.assignedTo.toString() : null;
  return {
    id: task._id.toString(),
    roomId: task.roomId.toString(),
    ...(roomName ? { roomName } : {}),
    title: task.title,
    description: task.description,
    createdBy: { id: createdById, name: userNames.get(createdById) ?? 'Member' },
    assignedTo: assignedToId
      ? { id: assignedToId, name: userNames.get(assignedToId) ?? 'Member' }
      : null,
    relatedSubject: task.relatedSubject,
    relatedTopic: task.relatedTopic,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    status: task.status,
    isOverdue: isTaskOverdue(task),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

function mapResource(
  res: SharedResourceDocument,
  userNames: Map<string, string>,
): SharedResourceDTO {
  const addedById = res.addedBy.toString();
  return {
    id: res._id.toString(),
    roomId: res.roomId.toString(),
    title: res.title,
    description: res.description,
    url: res.url,
    category: res.category,
    subject: res.subject,
    addedBy: { id: addedById, name: userNames.get(addedById) ?? 'Member' },
    createdAt: res.createdAt.toISOString(),
  };
}

async function computeRoomSummary(
  room: StudyRoomDocument,
  userRole: 'OWNER' | 'MEMBER',
): Promise<RoomSummaryDTO> {
  const roomId = room._id;
  const [memberCount, tasks] = await Promise.all([
    RoomMembershipModel.countDocuments({ roomId }),
    SharedTaskModel.find({ roomId }).select('status dueDate').lean(),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t)).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    id: roomId.toString(),
    name: room.name,
    description: room.description,
    university: room.university,
    course: room.course,
    semester: room.semester,
    subject: room.subject,
    color: room.color,
    ownerId: room.ownerId.toString(),
    userRole,
    memberCount,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    progressPercent,
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
  };
}

export async function createRoom(
  userId: string,
  input: CreateRoomInput,
): Promise<RoomDetailDTO> {
  const inviteCode = await generateUniqueInviteCode();
  const inviteCodeExpiresAt = new Date(Date.now() + INVITE_CODE_TTL_MS);

  const room = await StudyRoomModel.create({
    name: input.name,
    description: input.description,
    university: input.university,
    course: input.course,
    semester: input.semester,
    subject: input.subject,
    color: input.color,
    ownerId: new mongoose.Types.ObjectId(userId),
    inviteCode,
    inviteCodeExpiresAt,
  });

  await RoomMembershipModel.create({
    roomId: room._id,
    userId: new mongoose.Types.ObjectId(userId),
    role: 'OWNER',
  });

  await recordActivity(room._id, userId, 'room_created', `created the study room "${room.name}"`);
  return getRoomDetails(room._id.toString(), userId);
}

export async function listRoomsForUser(
  userId: string,
  search?: string,
): Promise<RoomSummaryDTO[]> {
  const memberships = await RoomMembershipModel.find({ userId }).lean();
  if (memberships.length === 0) return [];

  const roleByRoom = new Map(memberships.map((m) => [m.roomId.toString(), m.role]));
  const roomIds = memberships.map((m) => m.roomId);

  const filter: Record<string, unknown> = { _id: { $in: roomIds } };
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { subject: regex }, { course: regex }, { description: regex }];
  }

  const rooms = await StudyRoomModel.find(filter).sort({ updatedAt: -1 });
  return Promise.all(
    rooms.map((room) => computeRoomSummary(room, roleByRoom.get(room._id.toString()) ?? 'MEMBER')),
  );
}

export async function getRoomDetails(roomId: string, userId: string): Promise<RoomDetailDTO> {
  const { room, membership } = await requireMembership(roomId, userId);
  const summary = await computeRoomSummary(room, membership.role);

  const [memberships, upcomingRaw, activityRaw] = await Promise.all([
    RoomMembershipModel.find({ roomId }).sort({ role: -1, joinedAt: 1 }).limit(8).lean(),
    SharedTaskModel.find({
      roomId,
      status: { $ne: 'completed' },
      dueDate: { $ne: null },
    })
      .sort({ dueDate: 1 })
      .limit(5),
    RoomActivityModel.find({ roomId }).sort({ createdAt: -1 }).limit(10),
  ]);

  const memberNameMap = await buildUserNameMap([
    ...memberships.map((m) => m.userId),
    ...upcomingRaw.map((t) => t.createdBy),
    ...upcomingRaw.map((t) => t.assignedTo),
  ]);

  const detail: RoomDetailDTO = {
    ...summary,
    membersPreview: memberships.map((m) => ({
      userId: m.userId.toString(),
      name: memberNameMap.get(m.userId.toString()) ?? 'Member',
      role: m.role,
    })),
    upcomingDeadlines: upcomingRaw.map((t) => mapTask(t, memberNameMap, room.name)),
    recentActivity: activityRaw.map((a) => mapActivity(a, room.name)),
  };

  // Expose invite code ONLY to the room OWNER
  if (membership.role === 'OWNER') {
    const withCode = await StudyRoomModel.findById(roomId).select('+inviteCode inviteCodeExpiresAt').lean();
    if (withCode) {
      detail.inviteCode = withCode.inviteCode;
      detail.inviteCodeExpiresAt = withCode.inviteCodeExpiresAt.toISOString();
    }
  }

  return detail;
}

export async function updateRoom(
  roomId: string,
  userId: string,
  input: UpdateRoomInput,
): Promise<RoomDetailDTO> {
  const { room } = await requireOwner(roomId, userId);

  if (input.name !== undefined) room.name = input.name;
  if (input.description !== undefined) room.description = input.description;
  if (input.university !== undefined) room.university = input.university;
  if (input.course !== undefined) room.course = input.course;
  if (input.semester !== undefined) room.semester = input.semester;
  if (input.subject !== undefined) room.subject = input.subject;
  if (input.color !== undefined) room.color = input.color;

  await room.save();
  await recordActivity(room._id, userId, 'room_updated', 'updated room details');
  return getRoomDetails(roomId, userId);
}

export async function deleteRoom(roomId: string, userId: string): Promise<void> {
  await requireOwner(roomId, userId);
  await Promise.all([
    RoomMembershipModel.deleteMany({ roomId }),
    SharedSyllabusModel.deleteMany({ roomId }),
    MemberTopicProgressModel.deleteMany({ roomId }),
    SharedTaskModel.deleteMany({ roomId }),
    SharedResourceModel.deleteMany({ roomId }),
    RoomActivityModel.deleteMany({ roomId }),
    StudyRoomModel.findByIdAndDelete(roomId),
  ]);
}

export async function joinRoomByCode(
  userId: string,
  rawCode: string,
): Promise<RoomSummaryDTO> {
  const normalizedCode = rawCode.trim().toUpperCase();
  const room = await StudyRoomModel.findOne({ inviteCode: normalizedCode }).select(
    '+inviteCode +inviteCodeExpiresAt',
  );

  if (!room) {
    throw new AppError(404, 'Invalid invitation code. Double-check and try again.', 'INVALID_INVITE_CODE');
  }

  if (room.inviteCodeExpiresAt.getTime() < Date.now()) {
    throw new AppError(410, 'This invitation code has expired. Ask the room owner to regenerate it.', 'INVITE_CODE_EXPIRED');
  }

  const existing = await RoomMembershipModel.findOne({ roomId: room._id, userId });
  if (existing) {
    throw new AppError(409, 'You are already a member of this study room.', 'ALREADY_MEMBER');
  }

  await RoomMembershipModel.create({
    roomId: room._id,
    userId: new mongoose.Types.ObjectId(userId),
    role: 'MEMBER',
  });

  await recordActivity(room._id, userId, 'member_joined', 'joined the study room');
  return computeRoomSummary(room, 'MEMBER');
}

export async function leaveRoom(roomId: string, userId: string): Promise<void> {
  const { room, membership } = await requireMembership(roomId, userId);

  if (membership.role === 'OWNER') {
    throw new AppError(
      400,
      'Room owners cannot leave without deleting the room first.',
      'OWNER_CANNOT_LEAVE',
    );
  }

  await RoomMembershipModel.deleteOne({ _id: membership._id });
  // Unassign any pending tasks previously assigned to the departing member
  await SharedTaskModel.updateMany(
    { roomId: room._id, assignedTo: new mongoose.Types.ObjectId(userId), status: { $ne: 'completed' } },
    { $set: { assignedTo: null } },
  );
  await MemberTopicProgressModel.deleteMany({ roomId: room._id, userId: new mongoose.Types.ObjectId(userId) });
  await recordActivity(room._id, userId, 'member_left', 'left the study room');
}

export async function regenerateInviteCode(
  roomId: string,
  userId: string,
): Promise<{ inviteCode: string; inviteCodeExpiresAt: string }> {
  const { room } = await requireOwner(roomId, userId);
  const inviteCode = await generateUniqueInviteCode();
  const inviteCodeExpiresAt = new Date(Date.now() + INVITE_CODE_TTL_MS);

  room.inviteCode = inviteCode;
  room.inviteCodeExpiresAt = inviteCodeExpiresAt;
  await room.save();

  // Intentionally do NOT log the actual invite code inside activity history
  await recordActivity(room._id, userId, 'invite_regenerated', 'regenerated the room invitation code');
  return { inviteCode, inviteCodeExpiresAt: inviteCodeExpiresAt.toISOString() };
}

export async function listMembers(roomId: string, userId: string): Promise<MemberDTO[]> {
  await requireMembership(roomId, userId);
  const memberships = await RoomMembershipModel.find({ roomId }).sort({ role: -1, joinedAt: 1 }).lean();
  const userIds = memberships.map((m) => m.userId);
  const users = await UserModel.find({ _id: { $in: userIds } }).select('name email').lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return memberships.map((m) => {
    const u = userMap.get(m.userId.toString());
    return {
      id: m._id.toString(),
      userId: m.userId.toString(),
      name: u?.name ?? 'Member',
      email: u?.email ?? '',
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
    };
  });
}

export async function removeMember(
  roomId: string,
  ownerId: string,
  memberUserIdOrMembershipId: string,
): Promise<void> {
  const { room } = await requireOwner(roomId, ownerId);
  assertObjectId(memberUserIdOrMembershipId, 'Member not found.');

  const membership = await RoomMembershipModel.findOne({
    roomId: room._id,
    $or: [
      { _id: memberUserIdOrMembershipId },
      { userId: memberUserIdOrMembershipId },
    ],
  });

  if (!membership) {
    throw new AppError(404, 'Member not found in this room.', 'MEMBER_NOT_FOUND');
  }
  if (membership.role === 'OWNER' || membership.userId.toString() === ownerId) {
    throw new AppError(400, 'Room owners cannot remove themselves.', 'CANNOT_REMOVE_OWNER');
  }

  const removedName = await getActorName(membership.userId.toString());
  await RoomMembershipModel.deleteOne({ _id: membership._id });
  await SharedTaskModel.updateMany(
    { roomId: room._id, assignedTo: membership.userId, status: { $ne: 'completed' } },
    { $set: { assignedTo: null } },
  );
  await MemberTopicProgressModel.deleteMany({ roomId: room._id, userId: membership.userId });
  await recordActivity(room._id, ownerId, 'member_removed', `removed ${removedName} from the room`);
}

// ==================================================
// SHARED SYLLABUS & INDIVIDUAL / GROUP PROGRESS
// ==================================================

async function buildSharedSyllabusView(
  roomId: string,
  userId: string,
  syllabus: SharedSyllabusDocument | null,
): Promise<SharedSyllabusViewDTO | null> {
  if (!syllabus) return null;

  const [memberCount, allProgress] = await Promise.all([
    RoomMembershipModel.countDocuments({ roomId }),
    MemberTopicProgressModel.find({ roomId }).lean(),
  ]);

  const myProgressMap = new Map<string, TopicStatus>();
  const groupCompletedByTopic = new Map<string, number>();

  for (const record of allProgress) {
    if (record.userId.toString() === userId) {
      myProgressMap.set(record.topicId, record.status);
    }
    if (record.status === 'completed') {
      groupCompletedByTopic.set(
        record.topicId,
        (groupCompletedByTopic.get(record.topicId) ?? 0) + 1,
      );
    }
  }

  let totalTopics = 0;
  let myCompletedTopics = 0;
  let groupTotalCompletedSlots = 0;

  const units: SharedUnitViewDTO[] = [...syllabus.units]
    .sort((a, b) => a.order - b.order)
    .map((unit) => ({
      id: unit.id,
      number: unit.number,
      title: unit.title,
      order: unit.order,
      topics: [...unit.topics]
        .sort((a, b) => a.order - b.order)
        .map((topic) => {
          totalTopics += 1;
          const myStatus: TopicStatus = myProgressMap.get(topic.id) ?? 'not_started';
          if (myStatus === 'completed') myCompletedTopics += 1;
          const groupCompletedCount = groupCompletedByTopic.get(topic.id) ?? 0;
          groupTotalCompletedSlots += groupCompletedCount;
          const groupPercent =
            memberCount > 0 ? Math.round((groupCompletedCount / memberCount) * 100) : 0;

          return {
            id: topic.id,
            title: topic.title,
            subtopics: [...topic.subtopics],
            order: topic.order,
            myStatus,
            groupCompletedCount,
            groupMemberCount: memberCount,
            groupPercent,
          };
        }),
    }));

  const myProgressPercent =
    totalTopics > 0 ? Math.round((myCompletedTopics / totalTopics) * 100) : 0;
  const totalGroupSlots = totalTopics * Math.max(memberCount, 1);
  const groupProgressPercent =
    totalGroupSlots > 0 ? Math.round((groupTotalCompletedSlots / totalGroupSlots) * 100) : 0;

  return {
    roomId: syllabus.roomId.toString(),
    title: syllabus.title,
    code: syllabus.code,
    description: syllabus.description,
    sourceSubjectName: syllabus.sourceSubjectName,
    units,
    totalTopics,
    myCompletedTopics,
    myProgressPercent,
    groupProgressPercent,
    memberCount,
    updatedAt: syllabus.updatedAt.toISOString(),
  };
}

export async function getSharedSyllabus(
  roomId: string,
  userId: string,
): Promise<SharedSyllabusViewDTO | null> {
  await requireMembership(roomId, userId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  return buildSharedSyllabusView(roomId, userId, syllabus);
}

export async function shareSubjectCopy(
  roomId: string,
  ownerId: string,
  subjectId: string,
): Promise<SharedSyllabusViewDTO> {
  const { room } = await requireOwner(roomId, ownerId);
  assertObjectId(subjectId, 'Personal subject not found.');

  // Owner can only copy THEIR OWN personal subject — never anyone else's
  const source = await SubjectModel.findOne({ _id: subjectId, ownerId });
  if (!source) {
    throw new AppError(404, 'Personal subject not found.', 'SUBJECT_NOT_FOUND');
  }

  // Copy ONLY subject metadata, units, and topic titles/subtopics (NO personal progress, NO private notes)
  const copiedUnits: SharedUnitSubdoc[] = [...source.units]
    .sort((a, b) => a.order - b.order)
    .map((unit, uIdx) => ({
      id: `sunit_${crypto.randomUUID()}`,
      number: unit.number,
      title: unit.title,
      order: uIdx,
      topics: [...unit.topics]
        .sort((a, b) => a.order - b.order)
        .map((topic, tIdx) => ({
          id: `stopic_${crypto.randomUUID()}`,
          title: topic.title,
          subtopics: [...topic.subtopics],
          order: tIdx,
        })),
    }));

  // Reset old member progress records only if replacing an existing shared syllabus
  await MemberTopicProgressModel.deleteMany({ roomId: room._id });

  const syllabus = await SharedSyllabusModel.findOneAndUpdate(
    { roomId: room._id },
    {
      $set: {
        title: source.name,
        code: source.code,
        description: source.description,
        sourceSubjectName: source.name,
        units: copiedUnits,
        updatedBy: new mongoose.Types.ObjectId(ownerId),
      },
    },
    { upsert: true, new: true },
  );

  await recordActivity(room._id, ownerId, 'syllabus_shared', `shared a copy of "${source.name}" syllabus`);
  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function addSharedUnit(
  roomId: string,
  ownerId: string,
  input: SharedUnitCreateInput,
): Promise<SharedSyllabusViewDTO> {
  const { room } = await requireOwner(roomId, ownerId);
  let syllabus = await SharedSyllabusModel.findOne({ roomId: room._id });

  if (!syllabus) {
    syllabus = await SharedSyllabusModel.create({
      roomId: room._id,
      title: room.subject || room.name,
      code: '',
      description: '',
      sourceSubjectName: '',
      units: [],
      updatedBy: new mongoose.Types.ObjectId(ownerId),
    });
  }

  syllabus.units.push({
    id: `sunit_${crypto.randomUUID()}`,
    number: input.number?.trim() || String(syllabus.units.length + 1),
    title: input.title,
    order: syllabus.units.length,
    topics: [],
  });
  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();

  await recordActivity(room._id, ownerId, 'syllabus_updated', `added unit "${input.title}" to shared syllabus`);
  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function updateSharedUnit(
  roomId: string,
  ownerId: string,
  unitId: string,
  input: SharedUnitUpdateInput,
): Promise<SharedSyllabusViewDTO> {
  await requireOwner(roomId, ownerId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const unit = syllabus.units.find((u) => u.id === unitId);
  if (!unit) throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  if (input.number !== undefined) unit.number = input.number;
  if (input.title !== undefined) unit.title = input.title;
  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();

  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function deleteSharedUnit(
  roomId: string,
  ownerId: string,
  unitId: string,
): Promise<SharedSyllabusViewDTO> {
  await requireOwner(roomId, ownerId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const target = syllabus.units.find((u) => u.id === unitId);
  if (!target) throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  const removedTopicIds = target.topics.map((t) => t.id);

  syllabus.units = syllabus.units
    .filter((u) => u.id !== unitId)
    .map((u, idx) => ({ ...u, order: idx }));
  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();

  if (removedTopicIds.length > 0) {
    await MemberTopicProgressModel.deleteMany({ roomId, topicId: { $in: removedTopicIds } });
  }
  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function addSharedTopic(
  roomId: string,
  ownerId: string,
  unitId: string,
  input: SharedTopicCreateInput,
): Promise<SharedSyllabusViewDTO> {
  await requireOwner(roomId, ownerId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const unit = syllabus.units.find((u) => u.id === unitId);
  if (!unit) throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  unit.topics.push({
    id: `stopic_${crypto.randomUUID()}`,
    title: input.title,
    subtopics: input.subtopics ?? [],
    order: unit.topics.length,
  });
  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();

  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function updateSharedTopic(
  roomId: string,
  ownerId: string,
  unitId: string,
  topicId: string,
  input: SharedTopicUpdateInput,
): Promise<SharedSyllabusViewDTO> {
  await requireOwner(roomId, ownerId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const unit = syllabus.units.find((u) => u.id === unitId);
  if (!unit) throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  const topic = unit.topics.find((t) => t.id === topicId);
  if (!topic) throw new AppError(404, 'Topic not found.', 'TOPIC_NOT_FOUND');

  if (input.title !== undefined) topic.title = input.title;
  if (input.subtopics !== undefined) topic.subtopics = input.subtopics;
  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();

  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function deleteSharedTopic(
  roomId: string,
  ownerId: string,
  unitId: string,
  topicId: string,
): Promise<SharedSyllabusViewDTO> {
  await requireOwner(roomId, ownerId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const unit = syllabus.units.find((u) => u.id === unitId);
  if (!unit) throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');

  const before = unit.topics.length;
  unit.topics = unit.topics
    .filter((t) => t.id !== topicId)
    .map((t, idx) => ({ ...t, order: idx }));
  if (unit.topics.length === before) throw new AppError(404, 'Topic not found.', 'TOPIC_NOT_FOUND');

  syllabus.updatedBy = new mongoose.Types.ObjectId(ownerId);
  syllabus.markModified('units');
  await syllabus.save();
  await MemberTopicProgressModel.deleteMany({ roomId, topicId });

  return (await buildSharedSyllabusView(roomId, ownerId, syllabus))!;
}

export async function updateMemberTopicProgress(
  roomId: string,
  userId: string,
  topicId: string,
  input: MemberProgressUpdateInput,
): Promise<SharedSyllabusViewDTO> {
  await requireMembership(roomId, userId);
  const syllabus = await SharedSyllabusModel.findOne({ roomId });
  if (!syllabus) throw new AppError(404, 'Shared syllabus not found.', 'SYLLABUS_NOT_FOUND');

  const exists = syllabus.units.some((u) => u.topics.some((t) => t.id === topicId));
  if (!exists) throw new AppError(404, 'Shared topic not found.', 'TOPIC_NOT_FOUND');

  await MemberTopicProgressModel.findOneAndUpdate(
    {
      roomId: new mongoose.Types.ObjectId(roomId),
      userId: new mongoose.Types.ObjectId(userId),
      topicId,
    },
    { $set: { status: input.status } },
    { upsert: true, new: true },
  );

  return (await buildSharedSyllabusView(roomId, userId, syllabus))!;
}

// ==================================================
// COLLABORATIVE TASKS
// ==================================================

async function assertAssigneeIsMember(roomId: string, assigneeId: string | null | undefined): Promise<mongoose.Types.ObjectId | null> {
  if (!assigneeId) return null;
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
    throw new AppError(400, 'Assigned user is not a valid member of this room.', 'INVALID_ASSIGNEE');
  }
  const membership = await RoomMembershipModel.findOne({ roomId, userId: assigneeId });
  if (!membership) {
    throw new AppError(400, 'Assigned user must be a member of this study room.', 'INVALID_ASSIGNEE');
  }
  return new mongoose.Types.ObjectId(assigneeId);
}

export async function listRoomTasks(
  roomId: string,
  userId: string,
  filters: {
    scope?: string;
    status?: string;
    priority?: string;
    search?: string;
    sort?: string;
  } = {},
): Promise<SharedTaskDTO[]> {
  await requireMembership(roomId, userId);
  const query: Record<string, unknown> = { roomId };

  if (filters.scope === 'mine') {
    query.assignedTo = new mongoose.Types.ObjectId(userId);
  }
  if (filters.priority && ['low', 'medium', 'high'].includes(filters.priority)) {
    query.priority = filters.priority;
  }
  if (filters.status && ['todo', 'in_progress', 'completed'].includes(filters.status)) {
    query.status = filters.status;
  } else if (filters.status === 'pending') {
    query.status = { $ne: 'completed' };
  }
  if (filters.search && filters.search.trim()) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ title: regex }, { description: regex }, { relatedTopic: regex }, { relatedSubject: regex }];
  }

  const sortOrder: Record<string, 1 | -1> =
    filters.sort === 'deadline' ? { dueDate: 1, createdAt: -1 } : { createdAt: -1 };

  let tasks = await SharedTaskModel.find(query).sort(sortOrder);
  if (filters.status === 'overdue') {
    tasks = tasks.filter((t) => isTaskOverdue(t));
  }

  const userNames = await buildUserNameMap([
    ...tasks.map((t) => t.createdBy),
    ...tasks.map((t) => t.assignedTo),
  ]);
  return tasks.map((t) => mapTask(t, userNames));
}

export async function createRoomTask(
  roomId: string,
  ownerId: string,
  input: CreateSharedTaskInput,
): Promise<SharedTaskDTO> {
  const { room } = await requireOwner(roomId, ownerId);
  const assignedObjectId = await assertAssigneeIsMember(roomId, input.assignedTo);
  const dueDate = input.dueDate ? new Date(input.dueDate) : null;

  const task = await SharedTaskModel.create({
    roomId: room._id,
    title: input.title,
    description: input.description,
    createdBy: new mongoose.Types.ObjectId(ownerId),
    assignedTo: assignedObjectId,
    relatedSubject: input.relatedSubject,
    relatedTopic: input.relatedTopic,
    priority: input.priority,
    dueDate,
    status: input.status,
  });

  await recordActivity(room._id, ownerId, 'task_created', `created task "${task.title}"`);
  if (assignedObjectId) {
    const assigneeName = await getActorName(assignedObjectId.toString());
    await recordActivity(room._id, ownerId, 'task_assigned', `assigned "${task.title}" to ${assigneeName}`);
  }

  const names = await buildUserNameMap([task.createdBy, task.assignedTo]);
  return mapTask(task, names);
}

export async function updateRoomTask(
  roomId: string,
  userId: string,
  taskId: string,
  input: UpdateSharedTaskInput,
): Promise<SharedTaskDTO> {
  const { room, membership } = await requireMembership(roomId, userId);
  assertObjectId(taskId, 'Task not found.');

  const task = await SharedTaskModel.findOne({ _id: taskId, roomId: room._id });
  if (!task) {
    throw new AppError(404, 'Task not found in this room.', 'TASK_NOT_FOUND');
  }

  const isOwner = membership.role === 'OWNER';
  const isAssignee = task.assignedTo?.toString() === userId;

  if (!isOwner) {
    // Members may ONLY change status on tasks explicitly assigned to them
    const keys = Object.keys(input);
    if (!isAssignee || keys.some((k) => k !== 'status')) {
      throw new AppError(
        403,
        'You can only update the status of tasks assigned to you.',
        'FORBIDDEN_TASK_UPDATE',
      );
    }
  }

  const prevStatus = task.status;
  const prevAssignee = task.assignedTo?.toString() ?? null;

  if (isOwner) {
    if (input.title !== undefined) task.title = input.title;
    if (input.description !== undefined) task.description = input.description;
    if (input.relatedSubject !== undefined) task.relatedSubject = input.relatedSubject;
    if (input.relatedTopic !== undefined) task.relatedTopic = input.relatedTopic;
    if (input.priority !== undefined) task.priority = input.priority;
    if (input.dueDate !== undefined) {
      task.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    }
    if (input.assignedTo !== undefined) {
      task.assignedTo = await assertAssigneeIsMember(roomId, input.assignedTo);
    }
  }

  if (input.status !== undefined) {
    task.status = input.status;
  }

  await task.save();

  if (task.status === 'completed' && prevStatus !== 'completed') {
    await recordActivity(room._id, userId, 'task_completed', `completed task "${task.title}"`);
  }
  const nextAssignee = task.assignedTo?.toString() ?? null;
  if (isOwner && nextAssignee && nextAssignee !== prevAssignee) {
    const assigneeName = await getActorName(nextAssignee);
    await recordActivity(room._id, userId, 'task_assigned', `assigned "${task.title}" to ${assigneeName}`);
  }

  const names = await buildUserNameMap([task.createdBy, task.assignedTo]);
  return mapTask(task, names);
}

export async function deleteRoomTask(
  roomId: string,
  ownerId: string,
  taskId: string,
): Promise<void> {
  const { room } = await requireOwner(roomId, ownerId);
  assertObjectId(taskId, 'Task not found.');

  const deleted = await SharedTaskModel.findOneAndDelete({ _id: taskId, roomId: room._id });
  if (!deleted) {
    throw new AppError(404, 'Task not found in this room.', 'TASK_NOT_FOUND');
  }
}

// ==================================================
// SHARED RESOURCES
// ==================================================

export async function listRoomResources(
  roomId: string,
  userId: string,
  filters: { search?: string; category?: string } = {},
): Promise<SharedResourceDTO[]> {
  await requireMembership(roomId, userId);
  const query: Record<string, unknown> = { roomId };

  if (
    filters.category &&
    ['youtube', 'pdf', 'website', 'documentation', 'notes', 'pyq', 'other'].includes(filters.category)
  ) {
    query.category = filters.category;
  }
  if (filters.search && filters.search.trim()) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [{ title: regex }, { description: regex }, { subject: regex }];
  }

  const resources = await SharedResourceModel.find(query).sort({ createdAt: -1 });
  const names = await buildUserNameMap(resources.map((r) => r.addedBy));
  return resources.map((r) => mapResource(r, names));
}

export async function createRoomResource(
  roomId: string,
  userId: string,
  input: CreateResourceInput,
): Promise<SharedResourceDTO> {
  const { room } = await requireMembership(roomId, userId);

  const resource = await SharedResourceModel.create({
    roomId: room._id,
    title: input.title,
    description: input.description,
    url: input.url,
    category: input.category,
    subject: input.subject,
    addedBy: new mongoose.Types.ObjectId(userId),
  });

  await recordActivity(room._id, userId, 'resource_shared', `shared resource "${resource.title}"`);
  const names = await buildUserNameMap([resource.addedBy]);
  return mapResource(resource, names);
}

export async function deleteRoomResource(
  roomId: string,
  userId: string,
  resourceId: string,
): Promise<void> {
  const { room, membership } = await requireMembership(roomId, userId);
  assertObjectId(resourceId, 'Resource not found.');

  const resource = await SharedResourceModel.findOne({ _id: resourceId, roomId: room._id });
  if (!resource) {
    throw new AppError(404, 'Resource not found in this room.', 'RESOURCE_NOT_FOUND');
  }

  const isOwner = membership.role === 'OWNER';
  const isAuthor = resource.addedBy.toString() === userId;
  if (!isOwner && !isAuthor) {
    throw new AppError(403, 'You can only delete resources you shared.', 'FORBIDDEN_DELETE');
  }

  await SharedResourceModel.deleteOne({ _id: resource._id });
}

// ==================================================
// ACTIVITY & DASHBOARD SUMMARY
// ==================================================

export async function listRoomActivity(roomId: string, userId: string): Promise<RoomActivityDTO[]> {
  await requireMembership(roomId, userId);
  const items = await RoomActivityModel.find({ roomId }).sort({ createdAt: -1 }).limit(50);
  return items.map((item) => mapActivity(item));
}

export async function getCollaborativeDashboard(
  userId: string,
): Promise<CollaborativeDashboardDTO> {
  const rooms = await listRoomsForUser(userId);
  if (rooms.length === 0) {
    return { rooms: [], assignedTasks: [], upcomingDeadlines: [], recentActivity: [] };
  }

  const roomIds = rooms.map((r) => new mongoose.Types.ObjectId(r.id));
  const roomNameMap = new Map(rooms.map((r) => [r.id, r.name]));

  const [assignedRaw, upcomingRaw, activityRaw] = await Promise.all([
    SharedTaskModel.find({
      roomId: { $in: roomIds },
      assignedTo: new mongoose.Types.ObjectId(userId),
      status: { $ne: 'completed' },
    })
      .sort({ dueDate: 1, createdAt: -1 })
      .limit(6),
    SharedTaskModel.find({
      roomId: { $in: roomIds },
      status: { $ne: 'completed' },
      dueDate: { $ne: null },
    })
      .sort({ dueDate: 1 })
      .limit(6),
    RoomActivityModel.find({ roomId: { $in: roomIds } })
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const names = await buildUserNameMap([
    ...assignedRaw.map((t) => t.createdBy),
    ...assignedRaw.map((t) => t.assignedTo),
    ...upcomingRaw.map((t) => t.createdBy),
    ...upcomingRaw.map((t) => t.assignedTo),
  ]);

  return {
    rooms,
    assignedTasks: assignedRaw.map((t) => mapTask(t, names, roomNameMap.get(t.roomId.toString()))),
    upcomingDeadlines: upcomingRaw.map((t) =>
      mapTask(t, names, roomNameMap.get(t.roomId.toString())),
    ),
    recentActivity: activityRaw.map((a) =>
      mapActivity(a, roomNameMap.get(a.roomId.toString())),
    ),
  };
}
