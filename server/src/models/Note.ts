import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface NoteDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  subjectId: mongoose.Types.ObjectId | null;
  subjectName: string;
  subjectColor: string;
  unitId: string | null;
  topicId: string | null;
  tags: string[];
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<NoteDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    content: { type: String, maxlength: 50000, default: '' },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', default: null },
    subjectName: { type: String, trim: true, maxlength: 140, default: '' },
    subjectColor: { type: String, trim: true, maxlength: 16, default: '#6C5CE7' },
    unitId: { type: String, trim: true, maxlength: 80, default: null },
    topicId: { type: String, trim: true, maxlength: 80, default: null },
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, versionKey: false },
);

noteSchema.index({ ownerId: 1, pinned: -1, updatedAt: -1 });
noteSchema.index({ ownerId: 1, subjectId: 1 });

export const NoteModel: Model<NoteDocument> =
  mongoose.models.Note ?? mongoose.model<NoteDocument>('Note', noteSchema);

