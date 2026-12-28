import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { ExamType } from '../types/productivity.js';

export interface ExaminationDocument extends Document {
  ownerId: mongoose.Types.ObjectId;
  name: string;
  subjectId: mongoose.Types.ObjectId | null;
  subjectName: string;
  subjectColor: string;
  type: ExamType;
  date: string; // YYYY-MM-DD local date
  startTime: string; // HH:mm
  durationMinutes: number;
  venue: string;
  maxMarks: number | null;
  instructions: string;
  unitIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const examinationSchema = new Schema<ExaminationDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Examination name is required'],
      trim: true,
      minlength: 1,
      maxlength: 140,
    },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', default: null },
    subjectName: { type: String, trim: true, maxlength: 140, default: '' },
    subjectColor: { type: String, trim: true, maxlength: 16, default: '#6C5CE7' },
    type: {
      type: String,
      enum: [
        'mid_semester',
        'end_semester',
        'class_test',
        'practical',
        'viva',
        'assignment_deadline',
        'other',
      ],
      default: 'mid_semester',
      required: true,
    },
    date: { type: String, required: [true, 'Examination date is required'], trim: true, maxlength: 20 },
    startTime: { type: String, trim: true, maxlength: 10, default: '09:30' },
    durationMinutes: { type: Number, min: 5, max: 720, default: 120 },
    venue: { type: String, trim: true, maxlength: 160, default: '' },
    maxMarks: { type: Number, min: 0, max: 1000, default: null },
    instructions: { type: String, trim: true, maxlength: 1000, default: '' },
    unitIds: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

examinationSchema.index({ ownerId: 1, date: 1 });

export const ExaminationModel: Model<ExaminationDocument> =
  mongoose.models.Examination ??
  mongoose.model<ExaminationDocument>('Examination', examinationSchema);

