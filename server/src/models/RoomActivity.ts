import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface RoomActivityDocument extends Document {
  roomId: mongoose.Types.ObjectId;
  actorId: mongoose.Types.ObjectId;
  actorName: string;
  action: string;
  message: string;
  createdAt: Date;
}

const roomActivitySchema = new Schema<RoomActivityDocument>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: 'StudyRoom',
      required: true,
      index: true,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

roomActivitySchema.index({ roomId: 1, createdAt: -1 });

export const RoomActivityModel: Model<RoomActivityDocument> =
  mongoose.models.RoomActivity ??
  mongoose.model<RoomActivityDocument>('RoomActivity', roomActivitySchema);
