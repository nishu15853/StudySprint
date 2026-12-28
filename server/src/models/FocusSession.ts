import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface FocusSessionDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  clientSessionId: string;
  subjectId: mongoose.Types.ObjectId | null;
  subjectName: string;
  taskId: mongoose.Types.ObjectId | null;
  taskTitle: string;
  startedAt: Date;
  endedAt: Date;
  focusedSeconds: number;
  plannedSeconds: number;
  createdAt: Date;
}

const focusSessionSchema = new Schema<FocusSessionDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clientSessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', default: null },
    subjectName: { type: String, trim: true, maxlength: 140, default: '' },
    taskId: { type: Schema.Types.ObjectId, ref: 'PersonalTask', default: null },
    taskTitle: { type: String, trim: true, maxlength: 160, default: '' },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    focusedSeconds: { type: Number, required: true, min: 1, max: 60 * 60 * 12 },
    plannedSeconds: { type: Number, required: true, min: 1, max: 60 * 60 * 12 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

// Prevent duplicate completion writes for the same client focus session
focusSessionSchema.index({ ownerId: 1, clientSessionId: 1 }, { unique: true });
focusSessionSchema.index({ ownerId: 1, startedAt: -1 });

export const FocusSessionModel: Model<FocusSessionDocument> =
  mongoose.models.FocusSession ??
  mongoose.model<FocusSessionDocument>('FocusSession', focusSessionSchema);

