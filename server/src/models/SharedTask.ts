import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { SharedTaskPriority, SharedTaskStatus } from '../types/room.js';

export interface SharedTaskDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  createdBy: mongoose.Types.ObjectId;
  assignedTo: mongoose.Types.ObjectId | null;
  relatedSubject: string;
  relatedTopic: string;
  priority: SharedTaskPriority;
  dueDate: Date | null;
  status: SharedTaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

const sharedTaskSchema = new Schema<SharedTaskDocument>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'StudyRoom',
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
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    relatedSubject: { type: String, trim: true, maxlength: 120, default: '' },
    relatedTopic: { type: String, trim: true, maxlength: 160, default: '' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'completed'],
      default: 'todo',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

sharedTaskSchema.index({ roomId: 1, status: 1, dueDate: 1 });

export const SharedTaskModel: Model<SharedTaskDocument> =
  mongoose.models.SharedTask ?? mongoose.model<SharedTaskDocument>('SharedTask', sharedTaskSchema);
