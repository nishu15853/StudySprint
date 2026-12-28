import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { RoomRole } from '../types/room.js';

export interface RoomMembershipDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: RoomRole;
  joinedAt: Date;
}

const roomMembershipSchema = new Schema<RoomMembershipDocument>(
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
    role: {
      type: String,
      enum: ['OWNER', 'MEMBER'],
      required: true,
      default: 'MEMBER',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    versionKey: false,
  },
);

roomMembershipSchema.index({ roomId: 1, userId: 1 }, { unique: true });

export const RoomMembershipModel: Model<RoomMembershipDocument> =
  mongoose.models.RoomMembership ??
  mongoose.model<RoomMembershipDocument>('RoomMembership', roomMembershipSchema);
