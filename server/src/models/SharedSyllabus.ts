import crypto from 'node:crypto';
import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface SharedTopicSubdoc {
  id: string;
  title: string;
  subtopics: string[];
  order: number;
}

export interface SharedUnitSubdoc {
  id: string;
  number: string;
  title: string;
  order: number;
  topics: SharedTopicSubdoc[];
}

export interface SharedSyllabusDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  title: string;
  code: string;
  description: string;
  sourceSubjectName: string;
  units: SharedUnitSubdoc[];
  updatedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const sharedTopicSchema = new Schema<SharedTopicSubdoc>(
  {
    id: {
      type: String,
      required: true,
      default: () => `stopic_${crypto.randomUUID()}`,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    subtopics: { type: [String], default: [] },
    order: { type: Number, required: true, default: 0 },
  },
  { _id: false },
);

const sharedUnitSchema = new Schema<SharedUnitSubdoc>(
  {
    id: {
      type: String,
      required: true,
      default: () => `sunit_${crypto.randomUUID()}`,
    },
    number: { type: String, required: true, trim: true, maxlength: 24, default: '1' },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    order: { type: Number, required: true, default: 0 },
    topics: { type: [sharedTopicSchema], default: [] },
  },
  { _id: false },
);

const sharedSyllabusSchema = new Schema<SharedSyllabusDocument>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    code: { type: String, trim: true, maxlength: 32, default: '' },
    description: { type: String, trim: true, maxlength: 600, default: '' },
    sourceSubjectName: { type: String, trim: true, maxlength: 140, default: '' },
    units: { type: [sharedUnitSchema], default: [] },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const SharedSyllabusModel: Model<SharedSyllabusDocument> =
  mongoose.models.SharedSyllabus ??
  mongoose.model<SharedSyllabusDocument>('SharedSyllabus', sharedSyllabusSchema);
