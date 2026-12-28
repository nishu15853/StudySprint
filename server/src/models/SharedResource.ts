import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { ResourceCategory } from '../types/room.js';

export interface SharedResourceDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  url: string;
  category: ResourceCategory;
  subject: string;
  addedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const sharedResourceSchema = new Schema<SharedResourceDocument>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resource title is required'],
      trim: true,
      minlength: 1,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    url: {
      type: String,
      required: [true, 'Resource URL is required'],
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: ['youtube', 'pdf', 'website', 'documentation', 'notes', 'pyq', 'other'],
      default: 'other',
      required: true,
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    addedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

sharedResourceSchema.index({ roomId: 1, createdAt: -1 });

export const SharedResourceModel: Model<SharedResourceDocument> =
  mongoose.models.SharedResource ??
  mongoose.model<SharedResourceDocument>('SharedResource', sharedResourceSchema);
