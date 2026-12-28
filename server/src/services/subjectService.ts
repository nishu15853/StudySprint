import mongoose from 'mongoose';
import { ExaminationModel } from '../models/Examination.js';
import { FocusSessionModel } from '../models/FocusSession.js';
import { NoteModel } from '../models/Note.js';
import { PersonalTaskModel } from '../models/PersonalTask.js';
import {
  generateStableId,
  SubjectModel,
  toSubjectDTO,
  type SubjectDocument,
  type SubtopicSubdoc,
  type TopicSubdoc,
  type UnitSubdoc,
} from '../models/Subject.js';
import type {
  BulkImportItemResultDTO,
  BulkImportResponseDTO,
  SubjectDTO,
  TopicStatus,
} from '../types/subject.js';
import { AppError } from '../utils/errors.js';
import type {
  BulkImportSubjectsInput,
  CreateSubjectInput,
  CreateTopicInput,
  CreateUnitInput,
  ReorderTopicsInput,
  UpdateSubjectInput,
  UpdateTopicInput,
  UpdateUnitInput,
} from '../validators/subjectValidator.js';

function assertValidObjectId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, 'Subject not found.', 'SUBJECT_NOT_FOUND');
  }
}

async function findOwnedSubjectOrThrow(userId: string, subjectId: string): Promise<SubjectDocument> {
  assertValidObjectId(subjectId);
  const subject = await SubjectModel.findOne({ _id: subjectId, ownerId: userId });
  if (!subject) {
    throw new AppError(404, 'Subject not found.', 'SUBJECT_NOT_FOUND');
  }
  return subject;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeTitleKey(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function normalizeTopicSubdocs(
  topics: CreateSubjectInput['units'][number]['topics'],
  priorStatusByTitle?: Map<string, TopicStatus>,
): { normalized: TopicSubdoc[]; preservedCompleted: number } {
  let preservedCompleted = 0;

  const normalized: TopicSubdoc[] = topics.map((topic, topicIndex) => {
    const title = topic.title.trim();
    const matchedPriorStatus = priorStatusByTitle?.get(normalizeTitleKey(title));
    const status: TopicStatus = matchedPriorStatus ?? topic.status ?? 'not_started';
    if (matchedPriorStatus === 'completed') {
      preservedCompleted += 1;
    }

    const subtopicItems: SubtopicSubdoc[] =
      Array.isArray(topic.subtopicItems) && topic.subtopicItems.length > 0
        ? topic.subtopicItems.map((item) => ({
            id: item.id ?? generateStableId('subtopic'),
            title: item.title.trim(),
            ...(item.sourcePage ? { sourcePage: item.sourcePage } : {}),
          }))
        : (topic.subtopics ?? []).map((st) => ({
            id: generateStableId('subtopic'),
            title: st.trim(),
            ...(topic.sourcePage ? { sourcePage: topic.sourcePage } : {}),
          }));

    const subtopics =
      Array.isArray(topic.subtopics) && topic.subtopics.length > 0
        ? topic.subtopics.map((s) => s.trim()).filter(Boolean)
        : subtopicItems.map((s) => s.title);

    const needsReview = Boolean(topic.reviewRequired ?? topic.flaggedForReview);

    return {
      id: topic.id ?? generateStableId('topic'),
      title,
      originalDescription: (topic.originalDescription ?? '').trim(),
      status,
      subtopics,
      subtopicItems,
      ...(topic.sourcePage ? { sourcePage: topic.sourcePage } : {}),
      order: topic.order ?? topicIndex,
      flaggedForReview: needsReview,
      reviewRequired: needsReview,
    };
  });

  return { normalized, preservedCompleted };
}

function normalizeUnitSubdocs(
  units: CreateSubjectInput['units'],
  priorStatusByTitle?: Map<string, TopicStatus>,
): { normalized: UnitSubdoc[]; preservedCompleted: number } {
  let preservedCompleted = 0;

  const normalized: UnitSubdoc[] = units.map((unit, unitIndex) => {
    const unitNeedsReview = Boolean(unit.reviewRequired ?? unit.flaggedForReview);
    const { normalized: topics, preservedCompleted: unitPreserved } = normalizeTopicSubdocs(
      unit.topics,
      priorStatusByTitle,
    );
    preservedCompleted += unitPreserved;

    return {
      id: unit.id ?? generateStableId('unit'),
      number: unit.number?.trim() || String(unitIndex + 1),
      title: unit.title.trim(),
      ...(typeof unit.hours === 'number' ? { hours: unit.hours } : {}),
      ...(unit.sourcePage ? { sourcePage: unit.sourcePage } : {}),
      order: unit.order ?? unitIndex,
      flaggedForReview: unitNeedsReview,
      reviewRequired: unitNeedsReview,
      topics,
    };
  });

  return { normalized, preservedCompleted };
}

async function findMatchingSubject(
  userId: string,
  input: { name: string; code: string; semester: string },
): Promise<SubjectDocument | null> {
  const normalizedName = input.name.trim();
  const normalizedCode = input.code.trim();
  const normalizedSemester = input.semester.trim();

  const duplicateChecks: Array<Record<string, unknown>> = [
    {
      name: new RegExp(`^${escapeRegExp(normalizedName)}$`, 'i'),
      semester: normalizedSemester
        ? new RegExp(`^${escapeRegExp(normalizedSemester)}$`, 'i')
        : '',
    },
  ];

  if (normalizedCode) {
    duplicateChecks.push({
      code: new RegExp(`^${escapeRegExp(normalizedCode)}$`, 'i'),
    });
  }

  return SubjectModel.findOne({
    ownerId: userId,
    $or: duplicateChecks,
  });
}

function buildPriorStatusMap(subject: SubjectDocument): Map<string, TopicStatus> {
  const map = new Map<string, TopicStatus>();
  for (const unit of subject.units) {
    for (const topic of unit.topics) {
      if (topic.status !== 'not_started') {
        map.set(normalizeTitleKey(topic.title), topic.status);
      }
    }
  }
  return map;
}

export async function listSubjects(
  userId: string,
  filters: { search?: string; semester?: string } = {},
): Promise<SubjectDTO[]> {
  const query: Record<string, unknown> = { ownerId: userId };

  if (filters.semester && filters.semester.trim()) {
    query.semester = new RegExp(`^${escapeRegExp(filters.semester.trim())}$`, 'i');
  }

  if (filters.search && filters.search.trim()) {
    const regex = new RegExp(escapeRegExp(filters.search.trim()), 'i');
    query.$or = [{ name: regex }, { code: regex }, { description: regex }];
  }

  const subjects = await SubjectModel.find(query).sort({ updatedAt: -1 });
  return subjects.map(toSubjectDTO);
}

export async function getSubjectById(userId: string, subjectId: string): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  return toSubjectDTO(subject);
}

export async function createSubject(
  userId: string,
  input: CreateSubjectInput,
): Promise<SubjectDTO> {
  if (!input.allowDuplicate) {
    const existing = await findMatchingSubject(userId, {
      name: input.name,
      code: input.code,
      semester: input.semester,
    });

    if (existing) {
      throw new AppError(
        409,
        `A subject matching "${existing.name}" already exists. Rename it or confirm duplicate import.`,
        'DUPLICATE_SUBJECT',
      );
    }
  }

  const { normalized: normalizedUnits } = normalizeUnitSubdocs(input.units);

  const created = await SubjectModel.create({
    ownerId: new mongoose.Types.ObjectId(userId),
    name: input.name,
    code: input.code,
    semester: input.semester,
    university: input.university ?? '',
    degree: input.degree ?? '',
    courseCategory: input.courseCategory ?? '',
    ltp: input.ltp ?? '',
    ...(typeof input.credits === 'number' ? { credits: input.credits } : {}),
    ...(typeof input.totalHours === 'number' ? { totalHours: input.totalHours } : {}),
    color: input.color,
    description: input.description,
    units: normalizedUnits,
  });

  return toSubjectDTO(created);
}

export async function bulkImportSubjects(
  userId: string,
  input: BulkImportSubjectsInput,
): Promise<BulkImportResponseDTO> {
  const results: BulkImportItemResultDTO[] = [];
  const summary = {
    created: 0,
    replaced: 0,
    skipped: 0,
    conflicts: 0,
    errors: 0,
  };

  for (const item of input.subjects) {
    try {
      let existing: SubjectDocument | null = null;
      if (item.replaceSubjectId && mongoose.Types.ObjectId.isValid(item.replaceSubjectId)) {
        existing = await SubjectModel.findOne({ _id: item.replaceSubjectId, ownerId: userId });
      }
      if (!existing) {
        existing = await findMatchingSubject(userId, {
          name: item.name,
          code: item.code,
          semester: item.semester,
        });
      }

      if (existing && !item.resolution && !item.allowDuplicate) {
        const dto = toSubjectDTO(existing);
        results.push({
          clientId: item.clientId,
          name: item.name,
          code: item.code,
          status: 'conflict',
          existingSubject: {
            id: dto.id,
            name: dto.name,
            code: dto.code,
            semester: dto.semester,
            totalTopics: dto.totalTopics,
            completedTopics: dto.completedTopics,
          },
          message: `Matches existing subject "${dto.name}". Choose Skip, Import as Copy, or Replace.`,
        });
        summary.conflicts += 1;
        continue;
      }

      if (existing && item.resolution === 'skip') {
        results.push({
          clientId: item.clientId,
          name: item.name,
          code: item.code,
          status: 'skipped',
          message: `Skipped — kept existing "${existing.name}".`,
        });
        summary.skipped += 1;
        continue;
      }

      if (existing && item.resolution === 'replace') {
        const priorStatusMap = buildPriorStatusMap(existing);
        const { normalized: normalizedUnits, preservedCompleted } = normalizeUnitSubdocs(
          item.units,
          priorStatusMap,
        );

        existing.name = item.name;
        existing.code = item.code;
        existing.semester = item.semester;
        existing.university = item.university ?? existing.university ?? '';
        existing.degree = item.degree ?? existing.degree ?? '';
        existing.courseCategory = item.courseCategory ?? existing.courseCategory ?? '';
        existing.ltp = item.ltp ?? existing.ltp ?? '';
        if (typeof item.credits === 'number') existing.credits = item.credits;
        if (typeof item.totalHours === 'number') existing.totalHours = item.totalHours;
        existing.color = item.color;
        existing.description = item.description;
        existing.units = normalizedUnits;
        existing.markModified('units');
        await existing.save();

        results.push({
          clientId: item.clientId,
          name: item.name,
          code: item.code,
          status: 'replaced',
          subject: toSubjectDTO(existing),
          preservedCompletedTopics: preservedCompleted,
          message:
            preservedCompleted > 0
              ? `Replaced existing subject and preserved ${preservedCompleted} completed topic${preservedCompleted === 1 ? '' : 's'}.`
              : 'Replaced existing subject.',
        });
        summary.replaced += 1;
        continue;
      }

      // Create new (or explicit separate copy)
      const { normalized: normalizedUnits } = normalizeUnitSubdocs(item.units);
      const created = await SubjectModel.create({
        ownerId: new mongoose.Types.ObjectId(userId),
        name: item.name,
        code: item.code,
        semester: item.semester,
        university: item.university ?? '',
        degree: item.degree ?? '',
        courseCategory: item.courseCategory ?? '',
        ltp: item.ltp ?? '',
        ...(typeof item.credits === 'number' ? { credits: item.credits } : {}),
        ...(typeof item.totalHours === 'number' ? { totalHours: item.totalHours } : {}),
        color: item.color,
        description: item.description,
        units: normalizedUnits,
      });

      results.push({
        clientId: item.clientId,
        name: item.name,
        code: item.code,
        status: 'created',
        subject: toSubjectDTO(created),
      });
      summary.created += 1;
    } catch (err) {
      results.push({
        clientId: item.clientId,
        name: item.name,
        code: item.code,
        status: 'error',
        message: err instanceof Error ? err.message : 'Failed to import subject.',
      });
      summary.errors += 1;
    }
  }

  return { results, summary };
}

export async function updateSubject(
  userId: string,
  subjectId: string,
  input: UpdateSubjectInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);

  if (input.name !== undefined) subject.name = input.name;
  if (input.code !== undefined) subject.code = input.code;
  if (input.semester !== undefined) subject.semester = input.semester;
  if (input.university !== undefined) subject.university = input.university;
  if (input.degree !== undefined) subject.degree = input.degree;
  if (input.courseCategory !== undefined) subject.courseCategory = input.courseCategory;
  if (input.ltp !== undefined) subject.ltp = input.ltp;
  if (input.credits !== undefined) subject.credits = input.credits;
  if (input.totalHours !== undefined) subject.totalHours = input.totalHours;
  if (input.color !== undefined) subject.color = input.color;
  if (input.description !== undefined) subject.description = input.description;

  await subject.save();
  return toSubjectDTO(subject);
}

export async function deleteSubject(userId: string, subjectId: string): Promise<void> {
  assertValidObjectId(subjectId);
  const deleted = await SubjectModel.findOneAndDelete({ _id: subjectId, ownerId: userId });
  if (!deleted) {
    throw new AppError(404, 'Subject not found.', 'SUBJECT_NOT_FOUND');
  }
  await Promise.all([
    PersonalTaskModel.updateMany({ ownerId: userId, subjectId: deleted._id }, { $set: { subjectId: null, topicId: null } }),
    ExaminationModel.updateMany({ ownerId: userId, subjectId: deleted._id }, { $set: { subjectId: null, unitIds: [] } }),
    NoteModel.updateMany({ ownerId: userId, subjectId: deleted._id }, { $set: { subjectId: null, unitId: null, topicId: null } }),
    FocusSessionModel.updateMany({ ownerId: userId, subjectId: deleted._id }, { $set: { subjectId: null } }),
  ]);
}

export async function addUnit(
  userId: string,
  subjectId: string,
  input: CreateUnitInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const nextOrder = subject.units.length;
  subject.units.push({
    id: generateStableId('unit'),
    number: input.number?.trim() || String(nextOrder + 1),
    title: input.title,
    ...(typeof input.hours === 'number' ? { hours: input.hours } : {}),
    order: nextOrder,
    topics: [],
    flaggedForReview: false,
    reviewRequired: false,
  });
  await subject.save();
  return toSubjectDTO(subject);
}

export async function updateUnit(
  userId: string,
  subjectId: string,
  unitId: string,
  input: UpdateUnitInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const unit = subject.units.find((u) => u.id === unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }
  if (input.number !== undefined) unit.number = input.number;
  if (input.title !== undefined) unit.title = input.title;
  if (input.hours !== undefined) unit.hours = input.hours;
  if (input.flaggedForReview !== undefined) {
    unit.flaggedForReview = input.flaggedForReview;
    unit.reviewRequired = input.flaggedForReview;
  }
  if (input.reviewRequired !== undefined) {
    unit.reviewRequired = input.reviewRequired;
    unit.flaggedForReview = input.reviewRequired;
  }

  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}

export async function deleteUnit(
  userId: string,
  subjectId: string,
  unitId: string,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const initialLen = subject.units.length;
  subject.units = subject.units
    .filter((u) => u.id !== unitId)
    .map((u, idx) => ({ ...u, order: idx }));

  if (subject.units.length === initialLen) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }

  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}

export async function addTopic(
  userId: string,
  subjectId: string,
  unitId: string,
  input: CreateTopicInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const unit = subject.units.find((u) => u.id === unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }

  const subtopicItems: SubtopicSubdoc[] =
    Array.isArray(input.subtopicItems) && input.subtopicItems.length > 0
      ? input.subtopicItems.map((item) => ({
          id: item.id ?? generateStableId('subtopic'),
          title: item.title.trim(),
          ...(item.sourcePage ? { sourcePage: item.sourcePage } : {}),
        }))
      : (input.subtopics ?? []).map((st) => ({
          id: generateStableId('subtopic'),
          title: st.trim(),
        }));

  const subtopics =
    Array.isArray(input.subtopics) && input.subtopics.length > 0
      ? input.subtopics
      : subtopicItems.map((s) => s.title);

  unit.topics.push({
    id: generateStableId('topic'),
    title: input.title,
    originalDescription: input.originalDescription ?? '',
    status: input.status ?? 'not_started',
    subtopics,
    subtopicItems,
    order: unit.topics.length,
    flaggedForReview: false,
    reviewRequired: false,
  });

  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}

export async function updateTopic(
  userId: string,
  subjectId: string,
  unitId: string,
  topicId: string,
  input: UpdateTopicInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const unit = subject.units.find((u) => u.id === unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }
  const topic = unit.topics.find((t) => t.id === topicId);
  if (!topic) {
    throw new AppError(404, 'Topic not found.', 'TOPIC_NOT_FOUND');
  }

  if (input.title !== undefined) topic.title = input.title;
  if (input.originalDescription !== undefined) topic.originalDescription = input.originalDescription;
  if (input.status !== undefined) topic.status = input.status;
  if (input.subtopicItems !== undefined) {
    topic.subtopicItems = input.subtopicItems.map((item) => ({
      id: item.id ?? generateStableId('subtopic'),
      title: item.title.trim(),
      ...(item.sourcePage ? { sourcePage: item.sourcePage } : {}),
    }));
    topic.subtopics = topic.subtopicItems.map((s) => s.title);
  } else if (input.subtopics !== undefined) {
    topic.subtopics = input.subtopics;
    topic.subtopicItems = input.subtopics.map((st) => ({
      id: generateStableId('subtopic'),
      title: st.trim(),
    }));
  }
  if (input.flaggedForReview !== undefined) {
    topic.flaggedForReview = input.flaggedForReview;
    topic.reviewRequired = input.flaggedForReview;
  }
  if (input.reviewRequired !== undefined) {
    topic.reviewRequired = input.reviewRequired;
    topic.flaggedForReview = input.reviewRequired;
  }

  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}

export async function deleteTopic(
  userId: string,
  subjectId: string,
  unitId: string,
  topicId: string,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const unit = subject.units.find((u) => u.id === unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }

  const initialLen = unit.topics.length;
  unit.topics = unit.topics
    .filter((t) => t.id !== topicId)
    .map((t, idx) => ({ ...t, order: idx }));

  if (unit.topics.length === initialLen) {
    throw new AppError(404, 'Topic not found.', 'TOPIC_NOT_FOUND');
  }

  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}

export async function reorderTopics(
  userId: string,
  subjectId: string,
  unitId: string,
  input: ReorderTopicsInput,
): Promise<SubjectDTO> {
  const subject = await findOwnedSubjectOrThrow(userId, subjectId);
  const unit = subject.units.find((u) => u.id === unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.', 'UNIT_NOT_FOUND');
  }

  const topicMap = new Map(unit.topics.map((t) => [t.id, t]));
  const reordered = [];
  const seen = new Set<string>();

  for (const id of input.topicIds) {
    const found = topicMap.get(id);
    if (found && !seen.has(id)) {
      reordered.push(found);
      seen.add(id);
    }
  }
  for (const topic of unit.topics) {
    if (!seen.has(topic.id)) {
      reordered.push(topic);
    }
  }

  unit.topics = reordered.map((t, idx) => ({ ...t, order: idx }));
  subject.markModified('units');
  await subject.save();
  return toSubjectDTO(subject);
}
