import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { SafeUser } from '../types/auth.js';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  university?: string;
  course?: string;
  semester?: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    university: {
      type: String,
      trim: true,
      maxlength: [120, 'University cannot exceed 120 characters'],
      default: undefined,
    },
    course: {
      type: String,
      trim: true,
      maxlength: [120, 'Course cannot exceed 120 characters'],
      default: undefined,
    },
    semester: {
      type: String,
      trim: true,
      maxlength: [40, 'Semester cannot exceed 40 characters'],
      default: undefined,
    },
    avatar: {
      type: String,
      trim: true,
      maxlength: [500, 'Avatar URL cannot exceed 500 characters'],
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export function toSafeUser(user: UserDocument): SafeUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    university: user.university || undefined,
    course: user.course || undefined,
    semester: user.semester || undefined,
    avatar: user.avatar || undefined,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export const UserModel: Model<UserDocument> =
  mongoose.models.User ?? mongoose.model<UserDocument>('User', userSchema);
