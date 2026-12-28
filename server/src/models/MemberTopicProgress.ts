import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { TopicStatus } from '../types/room.js';

export interface MemberTopicProgressDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  topicId: string;
  status: TopicStatus;
  updatedAt: Date;
}

const memberTopicProgressSchema = new Schema<MemberTopicProgressDocument>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topicId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed', 'needs_revision'],
      required: true,
      default: 'not_started',
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
    versionKey: false,
  },
);

memberTopicProgressSchema.index({ roomId: 1, userId: 1, topicId: 1 }, { unique: true });

export const MemberTopicProgressModel: Model<MemberTopicProgressDocument> =
  mongoose.models.MemberTopicProgress ??
  mongoose.model<MemberTopicProgressDocument>('MemberTopicProgress', memberTopicProgressSchema);
