import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { PersonalTaskPriority, PersonalTaskStatus } from '../types/productivity.js';

export interface PersonalTaskDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  subjectId: mongoose.Types.ObjectId | null;
  subjectName: string;
  subjectColor: string;
  topicId: string | null;
  topicTitle: string;
  priority: PersonalTaskPriority;
  dueDate: string | null; // YYYY-MM-DD local calendar date
  status: PersonalTaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

const personalTaskSchema = new Schema<PersonalTaskDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', default: null },
    subjectName: { type: String, trim: true, maxlength: 140, default: '' },
    subjectColor: { type: String, trim: true, maxlength: 16, default: '#6C5CE7' },
    topicId: { type: String, trim: true, maxlength: 80, default: null },
    topicTitle: { type: String, trim: true, maxlength: 200, default: '' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
      required: true,
    },
    dueDate: { type: String, trim: true, maxlength: 20, default: null },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'completed'],
      default: 'todo',
      required: true,
    },
  },
  { timestamps: true, versionKey: false },
);

personalTaskSchema.index({ ownerId: 1, status: 1, dueDate: 1 });
personalTaskSchema.index({ ownerId: 1, subjectId: 1 });

export const PersonalTaskModel: Model<PersonalTaskDocument> =
  mongoose.models.PersonalTask ??
  mongoose.model<PersonalTaskDocument>('PersonalTask', personalTaskSchema);

