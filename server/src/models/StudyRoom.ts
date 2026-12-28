import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface StudyRoomDocument extends Document {
  name: string;
  description: string;
  university: string;
  course: string;
  semester: string;
  subject: string;
  color: string;
  ownerId: mongoose.Types.ObjectId;
  inviteCode: string;
  inviteCodeExpiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const studyRoomSchema = new Schema<StudyRoomDocument>(
  {
    name: {
      type: String,
      required: [true, 'Room name is required'],
      trim: true,
      minlength: [2, 'Room name must be at least 2 characters'],
      maxlength: [100, 'Room name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    university: { type: String, trim: true, maxlength: 120, default: '' },
    course: { type: String, trim: true, maxlength: 120, default: '' },
    semester: { type: String, trim: true, maxlength: 40, default: '' },
    subject: { type: String, trim: true, maxlength: 120, default: '' },
    color: { type: String, trim: true, default: '#6C5CE7' },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      select: false,
    },
    inviteCodeExpiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const StudyRoomModel: Model<StudyRoomDocument> =
  mongoose.models.StudyRoom ?? mongoose.model<StudyRoomDocument>('StudyRoom', studyRoomSchema);
