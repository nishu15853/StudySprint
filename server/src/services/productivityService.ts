import mongoose from 'mongoose';
import { ExaminationModel, type ExaminationDocument } from '../models/Examination.js';
import { FocusSessionModel, type FocusSessionDocument } from '../models/FocusSession.js';
import { NoteModel, type NoteDocument } from '../models/Note.js';
import { PersonalTaskModel, type PersonalTaskDocument } from '../models/PersonalTask.js';
import { SubjectModel, type SubjectDocument } from '../models/Subject.js';
import type {
  AnalyticsSummaryDTO,
  ExaminationDTO,
  FocusSessionDTO,
  NoteDTO,
  PersonalTaskDTO,
} from '../types/productivity.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateExamInput,
  CreateFocusSessionInput,
  CreateNoteInput,
  CreatePersonalTaskInput,
  UpdateExamInput,
  UpdateNoteInput,
  UpdatePersonalTaskInput,
} from '../validators/productivityValidator.js';

function getTodayLocalISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysFromToday(dateStr: string, now: Date = new Date()): number {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function assertObjectId(id: string, message = 'Resource not found.'): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, message, 'NOT_FOUND');
  }
}

async function resolveOwnedSubject(
  userId: string,
  subjectId: string | null | undefined,
): Promise<SubjectDocument | null> {
  if (!subjectId) return null;
  if (!mongoose.Types.ObjectId.isValid(subjectId)) {
    throw new AppError(400, 'Referenced subject is invalid.', 'INVALID_SUBJECT');
  }
  const subject = await SubjectModel.findOne({ _id: subjectId, ownerId: userId });
  if (!subject) {
    throw new AppError(400, 'Referenced subject was not found in your account.', 'INVALID_SUBJECT');
  }
  return subject;
}

function resolveTopicInfo(
  subject: SubjectDocument | null,
  topicId: string | null | undefined,
): { topicId: string | null; topicTitle: string } {
  if (!topicId || !subject) return { topicId: null, topicTitle: '' };
  for (const unit of subject.units) {
    const found = unit.topics.find((t) => t.id === topicId);
    if (found) return { topicId: found.id, topicTitle: found.title };
  }
  return { topicId: null, topicTitle: '' };
}

function isPersonalTaskOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate || status === 'completed') return false;
  return dueDate < getTodayLocalISO();
}

function mapPersonalTask(task: PersonalTaskDocument): PersonalTaskDTO {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    subjectId: task.subjectId ? task.subjectId.toString() : null,
    subjectName: task.subjectName,
    subjectColor: task.subjectColor,
    topicId: task.topicId,
    topicTitle: task.topicTitle,
    priority: task.priority,
    dueDate: task.dueDate,
    status: task.status,
    isOverdue: isPersonalTaskOverdue(task.dueDate, task.status),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

function computeExamPrep(
  exam: ExaminationDocument,
  subjectMap: Map<string, SubjectDocument>,
): { totalSelectedTopics: number; completedSelectedTopics: number; preparationPercent: number } {
  if (!exam.subjectId) {
    return { totalSelectedTopics: 0, completedSelectedTopics: 0, preparationPercent: 0 };
  }
  const subject = subjectMap.get(exam.subjectId.toString());
  if (!subject) {
    return { totalSelectedTopics: 0, completedSelectedTopics: 0, preparationPercent: 0 };
  }
  const unitFilter = exam.unitIds.length > 0 ? new Set(exam.unitIds) : null;
  let total = 0;
  let completed = 0;
  for (const unit of subject.units) {
    if (unitFilter && !unitFilter.has(unit.id)) continue;
    for (const topic of unit.topics) {
      total += 1;
      if (topic.status === 'completed') completed += 1;
    }
  }
  const preparationPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { totalSelectedTopics: total, completedSelectedTopics: completed, preparationPercent };
}

function mapExam(
  exam: ExaminationDocument,
  subjectMap: Map<string, SubjectDocument>,
): ExaminationDTO {
  const prep = computeExamPrep(exam, subjectMap);
  const daysRemaining = diffDaysFromToday(exam.date);
  return {
    id: exam._id.toString(),
    name: exam.name,
    subjectId: exam.subjectId ? exam.subjectId.toString() : null,
    subjectName: exam.subjectName,
    subjectColor: exam.subjectColor,
    type: exam.type,
    date: exam.date,
    startTime: exam.startTime,
    durationMinutes: exam.durationMinutes,
    venue: exam.venue,
    maxMarks: exam.maxMarks,
    instructions: exam.instructions,
    unitIds: [...exam.unitIds],
    ...prep,
    daysRemaining,
    isToday: daysRemaining === 0,
    isPast: daysRemaining < 0,
    createdAt: exam.createdAt.toISOString(),
    updatedAt: exam.updatedAt.toISOString(),
  };
}

function mapNote(note: NoteDocument): NoteDTO {
  return {
    id: note._id.toString(),
    title: note.title,
    content: note.content,
    subjectId: note.subjectId ? note.subjectId.toString() : null,
    subjectName: note.subjectName,
    subjectColor: note.subjectColor,
    unitId: note.unitId,
    topicId: note.topicId,
    tags: [...note.tags],
    pinned: note.pinned,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

function mapFocusSession(session: FocusSessionDocument): FocusSessionDTO {
  return {
    id: session._id.toString(),
    clientSessionId: session.clientSessionId,
    subjectId: session.subjectId ? session.subjectId.toString() : null,
    subjectName: session.subjectName,
    taskId: session.taskId ? session.taskId.toString() : null,
    taskTitle: session.taskTitle,
    startedAt: session.startedAt.toISOString(),
    endedAt: session.endedAt.toISOString(),
    focusedSeconds: session.focusedSeconds,
    plannedSeconds: session.plannedSeconds,
    createdAt: session.createdAt.toISOString(),
  };
}

function escapeRegExp(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ==================================================
// PERSONAL TASKS
// ==================================================

export async function listPersonalTasks(
  userId: string,
  filters: {
    view?: string;
    subjectId?: string;
    priority?: string;
    status?: string;
    search?: string;
    sort?: string;
  } = {},
): Promise<PersonalTaskDTO[]> {
  const query: Record<string, unknown> = { ownerId: userId };

  if (filters.subjectId && mongoose.Types.ObjectId.isValid(filters.subjectId)) {
    query.subjectId = new mongoose.Types.ObjectId(filters.subjectId);
  }
  if (filters.priority && ['low', 'medium', 'high'].includes(filters.priority)) {
    query.priority = filters.priority;
  }
  if (filters.status && ['todo', 'in_progress', 'completed'].includes(filters.status)) {
    query.status = filters.status;
  }
  if (filters.search?.trim()) {
    const regex = new RegExp(escapeRegExp(filters.search.trim()), 'i');
    query.$or = [{ title: regex }, { description: regex }, { subjectName: regex }, { topicTitle: regex }];
  }

  const sortSpec: Record<string, 1 | -1> =
    filters.sort === 'deadline' ? { dueDate: 1, createdAt: -1 } : { updatedAt: -1 };

  let tasks = await PersonalTaskModel.find(query).sort(sortSpec);
  const today = getTodayLocalISO();

  if (filters.view === 'today') {
    tasks = tasks.filter((t) => t.dueDate === today && t.status !== 'completed');
  } else if (filters.view === 'upcoming') {
    tasks = tasks.filter((t) => Boolean(t.dueDate && t.dueDate > today) && t.status !== 'completed');
  } else if (filters.view === 'overdue') {
    tasks = tasks.filter((t) => isPersonalTaskOverdue(t.dueDate, t.status));
  } else if (filters.view === 'completed') {
    tasks = tasks.filter((t) => t.status === 'completed');
  }

  return tasks.map(mapPersonalTask);
}

export async function createPersonalTask(
  userId: string,
  input: CreatePersonalTaskInput,
): Promise<PersonalTaskDTO> {
  const subject = await resolveOwnedSubject(userId, input.subjectId);
  const topicInfo = resolveTopicInfo(subject, input.topicId);

  const task = await PersonalTaskModel.create({
    ownerId: new mongoose.Types.ObjectId(userId),
    title: input.title,
    description: input.description,
    subjectId: subject ? subject._id : null,
    subjectName: subject ? subject.name : '',
    subjectColor: subject ? subject.color : '#6C5CE7',
    topicId: topicInfo.topicId,
    topicTitle: topicInfo.topicTitle,
    priority: input.priority,
    dueDate: input.dueDate ?? null,
    status: input.status,
  });

  return mapPersonalTask(task);
}

export async function updatePersonalTask(
  userId: string,
  taskId: string,
  input: UpdatePersonalTaskInput,
): Promise<PersonalTaskDTO> {
  assertObjectId(taskId, 'Task not found.');
  const task = await PersonalTaskModel.findOne({ _id: taskId, ownerId: userId });
  if (!task) throw new AppError(404, 'Task not found.', 'TASK_NOT_FOUND');

  if (input.title !== undefined) task.title = input.title;
  if (input.description !== undefined) task.description = input.description;
  if (input.priority !== undefined) task.priority = input.priority;
  if (input.dueDate !== undefined) task.dueDate = input.dueDate;
  if (input.status !== undefined) task.status = input.status;

  if (input.subjectId !== undefined) {
    const subject = await resolveOwnedSubject(userId, input.subjectId);
    task.subjectId = subject ? (subject._id as mongoose.Types.ObjectId) : null;
    task.subjectName = subject ? subject.name : '';
    task.subjectColor = subject ? subject.color : '#6C5CE7';
    if (input.topicId === undefined) {
      task.topicId = null;
      task.topicTitle = '';
    }
  }

  if (input.topicId !== undefined) {
    const subject = task.subjectId
      ? await SubjectModel.findOne({ _id: task.subjectId, ownerId: userId })
      : null;
    const info = resolveTopicInfo(subject, input.topicId);
    task.topicId = info.topicId;
    task.topicTitle = info.topicTitle;
  }

  await task.save();
  return mapPersonalTask(task);
}

export async function deletePersonalTask(userId: string, taskId: string): Promise<void> {
  assertObjectId(taskId, 'Task not found.');
  const deleted = await PersonalTaskModel.findOneAndDelete({ _id: taskId, ownerId: userId });
  if (!deleted) throw new AppError(404, 'Task not found.', 'TASK_NOT_FOUND');
}

// ==================================================
// EXAMINATIONS
// ==================================================

export async function listExaminations(userId: string): Promise<ExaminationDTO[]> {
  const [exams, subjects] = await Promise.all([
    ExaminationModel.find({ ownerId: userId }).sort({ date: 1, startTime: 1 }),
    SubjectModel.find({ ownerId: userId }),
  ]);
  const subjectMap = new Map(subjects.map((s) => [s._id.toString(), s]));
  return exams.map((exam) => mapExam(exam, subjectMap));
}

export async function createExamination(
  userId: string,
  input: CreateExamInput,
): Promise<ExaminationDTO> {
  const subject = await resolveOwnedSubject(userId, input.subjectId);
  const validUnitIds = subject
    ? input.unitIds.filter((uid) => subject.units.some((u) => u.id === uid))
    : [];

  const exam = await ExaminationModel.create({
    ownerId: new mongoose.Types.ObjectId(userId),
    name: input.name,
    subjectId: subject ? subject._id : null,
    subjectName: subject ? subject.name : '',
    subjectColor: subject ? subject.color : '#6C5CE7',
    type: input.type,
    date: input.date,
    startTime: input.startTime,
    durationMinutes: input.durationMinutes,
    venue: input.venue,
    maxMarks: input.maxMarks ?? null,
    instructions: input.instructions,
    unitIds: validUnitIds,
  });

  const subjectMap = new Map<string, SubjectDocument>();
  if (subject) subjectMap.set(subject._id.toString(), subject);
  return mapExam(exam, subjectMap);
}

export async function updateExamination(
  userId: string,
  examId: string,
  input: UpdateExamInput,
): Promise<ExaminationDTO> {
  assertObjectId(examId, 'Examination not found.');
  const exam = await ExaminationModel.findOne({ _id: examId, ownerId: userId });
  if (!exam) throw new AppError(404, 'Examination not found.', 'EXAM_NOT_FOUND');

  if (input.name !== undefined) exam.name = input.name;
  if (input.type !== undefined) exam.type = input.type;
  if (input.date !== undefined) exam.date = input.date;
  if (input.startTime !== undefined) exam.startTime = input.startTime;
  if (input.durationMinutes !== undefined) exam.durationMinutes = input.durationMinutes;
  if (input.venue !== undefined) exam.venue = input.venue;
  if (input.maxMarks !== undefined) exam.maxMarks = input.maxMarks;
  if (input.instructions !== undefined) exam.instructions = input.instructions;

  let subject: SubjectDocument | null = null;
  if (input.subjectId !== undefined) {
    subject = await resolveOwnedSubject(userId, input.subjectId);
    exam.subjectId = subject ? (subject._id as mongoose.Types.ObjectId) : null;
    exam.subjectName = subject ? subject.name : '';
    exam.subjectColor = subject ? subject.color : '#6C5CE7';
    if (input.unitIds === undefined) exam.unitIds = [];
  } else if (exam.subjectId) {
    subject = await SubjectModel.findOne({ _id: exam.subjectId, ownerId: userId });
  }

  if (input.unitIds !== undefined) {
    exam.unitIds = subject
      ? input.unitIds.filter((uid) => subject!.units.some((u) => u.id === uid))
      : [];
  }

  await exam.save();
  const subjectMap = new Map<string, SubjectDocument>();
  if (subject) subjectMap.set(subject._id.toString(), subject);
  return mapExam(exam, subjectMap);
}

export async function deleteExamination(userId: string, examId: string): Promise<void> {
  assertObjectId(examId, 'Examination not found.');
  const deleted = await ExaminationModel.findOneAndDelete({ _id: examId, ownerId: userId });
  if (!deleted) throw new AppError(404, 'Examination not found.', 'EXAM_NOT_FOUND');
}

// ==================================================
// NOTES (PRIVATE PER USER)
// ==================================================

export async function listNotes(
  userId: string,
  filters: { search?: string; subjectId?: string; tag?: string } = {},
): Promise<NoteDTO[]> {
  const query: Record<string, unknown> = { ownerId: userId };

  if (filters.subjectId && mongoose.Types.ObjectId.isValid(filters.subjectId)) {
    query.subjectId = new mongoose.Types.ObjectId(filters.subjectId);
  }
  if (filters.tag?.trim()) {
    query.tags = new RegExp(`^${escapeRegExp(filters.tag.trim())}$`, 'i');
  }
  if (filters.search?.trim()) {
    const regex = new RegExp(escapeRegExp(filters.search.trim()), 'i');
    query.$or = [{ title: regex }, { content: regex }, { subjectName: regex }, { tags: regex }];
  }

  const notes = await NoteModel.find(query).sort({ pinned: -1, updatedAt: -1 });
  return notes.map(mapNote);
}

export async function createNote(userId: string, input: CreateNoteInput): Promise<NoteDTO> {
  const subject = await resolveOwnedSubject(userId, input.subjectId);
  const cleanTags = Array.from(
    new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
  ).slice(0, 15);

  const note = await NoteModel.create({
    ownerId: new mongoose.Types.ObjectId(userId),
    title: input.title,
    content: input.content,
    subjectId: subject ? subject._id : null,
    subjectName: subject ? subject.name : '',
    subjectColor: subject ? subject.color : '#6C5CE7',
    unitId: input.unitId ?? null,
    topicId: input.topicId ?? null,
    tags: cleanTags,
    pinned: input.pinned,
  });

  return mapNote(note);
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: UpdateNoteInput,
): Promise<NoteDTO> {
  assertObjectId(noteId, 'Note not found.');
  const note = await NoteModel.findOne({ _id: noteId, ownerId: userId });
  if (!note) throw new AppError(404, 'Note not found.', 'NOTE_NOT_FOUND');

  if (input.title !== undefined) note.title = input.title;
  if (input.content !== undefined) note.content = input.content;
  if (input.pinned !== undefined) note.pinned = input.pinned;
  if (input.unitId !== undefined) note.unitId = input.unitId;
  if (input.topicId !== undefined) note.topicId = input.topicId;
  if (input.tags !== undefined) {
    note.tags = Array.from(
      new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
    ).slice(0, 15);
  }
  if (input.subjectId !== undefined) {
    const subject = await resolveOwnedSubject(userId, input.subjectId);
    note.subjectId = subject ? (subject._id as mongoose.Types.ObjectId) : null;
    note.subjectName = subject ? subject.name : '';
    note.subjectColor = subject ? subject.color : '#6C5CE7';
  }

  await note.save();
  return mapNote(note);
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  assertObjectId(noteId, 'Note not found.');
  const deleted = await NoteModel.findOneAndDelete({ _id: noteId, ownerId: userId });
  if (!deleted) throw new AppError(404, 'Note not found.', 'NOTE_NOT_FOUND');
}

// ==================================================
// FOCUS SESSIONS (DEDUPLICATED BY clientSessionId)
// ==================================================

export async function listFocusSessions(userId: string): Promise<FocusSessionDTO[]> {
  const sessions = await FocusSessionModel.find({ ownerId: userId })
    .sort({ startedAt: -1 })
    .limit(100);
  return sessions.map(mapFocusSession);
}

export async function recordFocusSession(
  userId: string,
  input: CreateFocusSessionInput,
): Promise<{ session: FocusSessionDTO; duplicate: boolean }> {
  const existing = await FocusSessionModel.findOne({
    ownerId: userId,
    clientSessionId: input.clientSessionId,
  });
  if (existing) {
    return { session: mapFocusSession(existing), duplicate: true };
  }

  const startedAt = new Date(input.startedAt);
  const endedAt = new Date(input.endedAt);
  if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime()) || endedAt < startedAt) {
    throw new AppError(400, 'Invalid focus session timestamps.', 'INVALID_TIMESTAMPS');
  }

  const subject = await resolveOwnedSubject(userId, input.subjectId);
  let taskObjId: mongoose.Types.ObjectId | null = null;
  let taskTitle = '';
  if (input.taskId && mongoose.Types.ObjectId.isValid(input.taskId)) {
    const task = await PersonalTaskModel.findOne({ _id: input.taskId, ownerId: userId });
    if (task) {
      taskObjId = task._id as mongoose.Types.ObjectId;
      taskTitle = task.title;
    }
  }

  try {
    const created = await FocusSessionModel.create({
      ownerId: new mongoose.Types.ObjectId(userId),
      clientSessionId: input.clientSessionId,
      subjectId: subject ? subject._id : null,
      subjectName: subject ? subject.name : '',
      taskId: taskObjId,
      taskTitle,
      startedAt,
      endedAt,
      focusedSeconds: input.focusedSeconds,
      plannedSeconds: input.plannedSeconds,
    });
    return { session: mapFocusSession(created), duplicate: false };
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000) {
      const winner = await FocusSessionModel.findOne({
        ownerId: userId,
        clientSessionId: input.clientSessionId,
      });
      if (winner) return { session: mapFocusSession(winner), duplicate: true };
    }
    throw err;
  }
}

// ==================================================
// REAL ANALYTICS AGGREGATION
// ==================================================

export async function getAnalyticsSummary(userId: string): Promise<AnalyticsSummaryDTO> {
  const [subjects, tasks, exams, sessions] = await Promise.all([
    SubjectModel.find({ ownerId: userId }),
    PersonalTaskModel.find({ ownerId: userId }),
    ExaminationModel.find({ ownerId: userId }).sort({ date: 1 }),
    FocusSessionModel.find({ ownerId: userId }).sort({ startedAt: -1 }),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s._id.toString(), s]));

  let totalTopics = 0;
  let completedTopics = 0;
  let inProgressTopics = 0;
  let needsRevisionTopics = 0;
  let notStartedTopics = 0;

  const bySubject = subjects.map((subject) => {
    let sDone = 0;
    let sProg = 0;
    let sRev = 0;
    let sNot = 0;
    for (const unit of subject.units) {
      for (const topic of unit.topics) {
        if (topic.status === 'completed') sDone += 1;
        else if (topic.status === 'in_progress') sProg += 1;
        else if (topic.status === 'needs_revision') sRev += 1;
        else sNot += 1;
      }
    }
    const sTotal = sDone + sProg + sRev + sNot;
    totalTopics += sTotal;
    completedTopics += sDone;
    inProgressTopics += sProg;
    needsRevisionTopics += sRev;
    notStartedTopics += sNot;
    return {
      id: subject._id.toString(),
      name: subject.name,
      code: subject.code,
      color: subject.color,
      completed: sDone,
      inProgress: sProg,
      needsRevision: sRev,
      notStarted: sNot,
      total: sTotal,
      progressPercent: sTotal > 0 ? Math.round((sDone / sTotal) * 100) : 0,
    };
  });

  const taskCompleted = tasks.filter((t) => t.status === 'completed').length;
  const taskInProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const taskTodo = tasks.filter((t) => t.status === 'todo').length;
  const taskOverdue = tasks.filter((t) => isPersonalTaskOverdue(t.dueDate, t.status)).length;

  // Last 7 local days focus minutes
  const today = new Date();
  const dailyBuckets: Array<{ date: string; label: string; seconds: number }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = getTodayLocalISO(dt);
    const label = dt.toLocaleDateString('en-IN', { weekday: 'short' });
    dailyBuckets.push({ date: key, label, seconds: 0 });
  }
  const bucketMap = new Map(dailyBuckets.map((b) => [b.date, b]));
  const todayKey = getTodayLocalISO(today);
  let todaySeconds = 0;
  let weekSeconds = 0;

  for (const session of sessions) {
    const key = getTodayLocalISO(session.endedAt);
    if (key === todayKey) todaySeconds += session.focusedSeconds;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.seconds += session.focusedSeconds;
      weekSeconds += session.focusedSeconds;
    }
  }

  return {
    syllabus: {
      totalSubjects: subjects.length,
      totalTopics,
      completedTopics,
      inProgressTopics,
      needsRevisionTopics,
      notStartedTopics,
      overallPercent: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      bySubject,
    },
    tasks: {
      total: tasks.length,
      completed: taskCompleted,
      inProgress: taskInProgress,
      todo: taskTodo,
      overdue: taskOverdue,
      completionPercent: tasks.length > 0 ? Math.round((taskCompleted / tasks.length) * 100) : 0,
    },
    focus: {
      todaySeconds,
      weekSeconds,
      totalSessions: sessions.length,
      daily: dailyBuckets.map((b) => ({
        date: b.date,
        label: b.label,
        minutes: Math.round(b.seconds / 60),
      })),
    },
    exams: exams
      .filter((e) => diffDaysFromToday(e.date) >= 0)
      .slice(0, 6)
      .map((exam) => {
        const prep = computeExamPrep(exam, subjectMap);
        return {
          id: exam._id.toString(),
          name: exam.name,
          subjectName: exam.subjectName,
          date: exam.date,
          daysRemaining: diffDaysFromToday(exam.date),
          preparationPercent: prep.preparationPercent,
          totalSelectedTopics: prep.totalSelectedTopics,
          completedSelectedTopics: prep.completedSelectedTopics,
        };
      }),
  };
}

