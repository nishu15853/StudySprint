import crypto from 'node:crypto';
import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { SubjectDTO, SubtopicDTO, TopicDTO, TopicStatus, UnitDTO } from '../types/subject.js';

export interface SubtopicSubdoc {
  id: string;
  title: string;
  sourcePage?: number;
}

export interface TopicSubdoc {
  id: string;
  title: string;
  originalDescription?: string;
  status: TopicStatus;
  subtopics: string[];
  subtopicItems?: SubtopicSubdoc[];
  sourcePage?: number;
  order: number;
  flaggedForReview: boolean;
  reviewRequired?: boolean;
}

export interface UnitSubdoc {
  id: string;
  number: string;
  title: string;
  hours?: number;
  sourcePage?: number;
  order: number;
  topics: TopicSubdoc[];
  flaggedForReview: boolean;
  reviewRequired?: boolean;
}

export interface SubjectDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  name: string;
  code: string;
  semester: string;
  university?: string;
  degree?: string;
  courseCategory?: string;
  ltp?: string;
  credits?: number;
  totalHours?: number;
  color: string;
  description: string;
  units: UnitSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

export function generateStableId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

const subtopicSchema = new Schema<SubtopicSubdoc>(
  {
    id: {
      type: String,
      required: true,
      default: () => generateStableId('subtopic'),
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 260,
    },
    sourcePage: {
      type: Number,
      min: 1,
    },
  },
  { _id: false },
);

const topicSchema = new Schema<TopicSubdoc>(
  {
    id: {
      type: String,
      required: true,
      default: () => generateStableId('topic'),
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 240,
    },
    originalDescription: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed', 'needs_revision'],
      default: 'not_started',
      required: true,
    },
    subtopics: {
      type: [String],
      default: [],
    },
    subtopicItems: {
      type: [subtopicSchema],
      default: [],
    },
    sourcePage: {
      type: Number,
      min: 1,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    flaggedForReview: {
      type: Boolean,
      default: false,
    },
    reviewRequired: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const unitSchema = new Schema<UnitSubdoc>(
  {
    id: {
      type: String,
      required: true,
      default: () => generateStableId('unit'),
    },
    number: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
      default: '1',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 220,
    },
    hours: {
      type: Number,
      min: 0,
      max: 500,
    },
    sourcePage: {
      type: Number,
      min: 1,
    },
    order: {
      type: Number,
      required: true,
      default: 0,
    },
    topics: {
      type: [topicSchema],
      default: [],
    },
    flaggedForReview: {
      type: Boolean,
      default: false,
    },
    reviewRequired: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const subjectSchema = new Schema<SubjectDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [1, 'Subject name is required'],
      maxlength: [160, 'Subject name cannot exceed 160 characters'],
    },
    code: {
      type: String,
      trim: true,
      maxlength: [32, 'Subject code cannot exceed 32 characters'],
      default: '',
    },
    semester: {
      type: String,
      trim: true,
      maxlength: [40, 'Semester cannot exceed 40 characters'],
      default: '',
    },
    university: {
      type: String,
      trim: true,
      maxlength: [160, 'University cannot exceed 160 characters'],
      default: '',
    },
    degree: {
      type: String,
      trim: true,
      maxlength: [120, 'Degree cannot exceed 120 characters'],
      default: '',
    },
    courseCategory: {
      type: String,
      trim: true,
      maxlength: [40, 'Course category cannot exceed 40 characters'],
      default: '',
    },
    ltp: {
      type: String,
      trim: true,
      maxlength: [32, 'L-T-P cannot exceed 32 characters'],
      default: '',
    },
    credits: {
      type: Number,
      min: 0,
      max: 60,
    },
    totalHours: {
      type: Number,
      min: 0,
      max: 1000,
    },
    color: {
      type: String,
      trim: true,
      default: '#6C5CE7',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters'],
      default: '',
    },
    units: {
      type: [unitSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

subjectSchema.index({ ownerId: 1, updatedAt: -1 });
subjectSchema.index({ ownerId: 1, semester: 1 });

export function toSubjectDTO(subject: SubjectDocument): SubjectDTO {
  const units: UnitDTO[] = [...subject.units]
    .sort((a, b) => a.order - b.order)
    .map((unit) => {
      const topics: TopicDTO[] = [...unit.topics]
        .sort((a, b) => a.order - b.order)
        .map((topic) => {
          const structuredItems: SubtopicDTO[] =
            Array.isArray(topic.subtopicItems) && topic.subtopicItems.length > 0
              ? topic.subtopicItems.map((item) => ({
                  id: item.id,
                  title: item.title,
                  ...(item.sourcePage ? { sourcePage: item.sourcePage } : {}),
                }))
              : (topic.subtopics ?? []).map((title, idx) => ({
                  id: `${topic.id}_sub_${idx}`,
                  title,
                  ...(topic.sourcePage ? { sourcePage: topic.sourcePage } : {}),
                }));

          const flatSubtopics =
            Array.isArray(topic.subtopics) && topic.subtopics.length > 0
              ? [...topic.subtopics]
              : structuredItems.map((s) => s.title);

          const needsReview = Boolean(topic.reviewRequired || topic.flaggedForReview);

          return {
            id: topic.id,
            title: topic.title,
            originalDescription: topic.originalDescription || '',
            status: topic.status,
            subtopics: flatSubtopics,
            subtopicItems: structuredItems,
            ...(topic.sourcePage ? { sourcePage: topic.sourcePage } : {}),
            order: topic.order,
            flaggedForReview: needsReview,
            reviewRequired: needsReview,
          };
        });

      const unitNeedsReview = Boolean(unit.reviewRequired || unit.flaggedForReview);

      return {
        id: unit.id,
        number: unit.number,
        title: unit.title,
        ...(typeof unit.hours === 'number' ? { hours: unit.hours } : {}),
        ...(unit.sourcePage ? { sourcePage: unit.sourcePage } : {}),
        order: unit.order,
        topics,
        flaggedForReview: unitNeedsReview,
        reviewRequired: unitNeedsReview,
      };
    });

  const totalTopics = units.reduce((sum, u) => sum + u.topics.length, 0);
  const completedTopics = units.reduce(
    (sum, u) => sum + u.topics.filter((t) => t.status === 'completed').length,
    0,
  );
  const progressPercent =
    totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    id: subject._id.toString(),
    name: subject.name,
    code: subject.code || '',
    semester: subject.semester || '',
    university: subject.university || '',
    degree: subject.degree || '',
    courseCategory: subject.courseCategory || '',
    ltp: subject.ltp || '',
    ...(typeof subject.credits === 'number' ? { credits: subject.credits } : {}),
    ...(typeof subject.totalHours === 'number' ? { totalHours: subject.totalHours } : {}),
    color: subject.color || '#6C5CE7',
    description: subject.description || '',
    units,
    totalTopics,
    completedTopics,
    progressPercent,
    createdAt: subject.createdAt.toISOString(),
    updatedAt: subject.updatedAt.toISOString(),
  };
}

export const SubjectModel: Model<SubjectDocument> =
  mongoose.models.Subject ?? mongoose.model<SubjectDocument>('Subject', subjectSchema);
