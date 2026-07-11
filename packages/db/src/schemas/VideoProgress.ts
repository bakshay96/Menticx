import { Schema, model, models, Document, Types } from 'mongoose';

export interface VideoProgressDocument extends Document {
  tenant_id: Types.ObjectId;
  studentId: Types.ObjectId;
  subjectId: Types.ObjectId;
  courseId: Types.ObjectId;
  watchedSeconds: number;
  totalSeconds: number;
  completionPercent: number;
  isCompleted: boolean;
  lastWatchedAt: Date;
  qualityPreference: '360p' | '480p' | '720p' | '1080p' | 'auto';
}

const VideoProgressSchema = new Schema<VideoProgressDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    watchedSeconds: { type: Number, default: 0 },
    totalSeconds: { type: Number, default: 0 },
    completionPercent: { type: Number, default: 0, min: 0, max: 100 },
    isCompleted: { type: Boolean, default: false },
    lastWatchedAt: { type: Date, default: Date.now },
    qualityPreference: {
      type: String,
      enum: ['360p', '480p', '720p', '1080p', 'auto'],
      default: 'auto',
    },
  },
  { timestamps: true }
);

// Unique per student+subject within a tenant
VideoProgressSchema.index(
  { tenant_id: 1, studentId: 1, subjectId: 1 },
  { unique: true }
);
VideoProgressSchema.index({ tenant_id: 1, studentId: 1, courseId: 1 });

export const VideoProgress =
  models.VideoProgress || model<VideoProgressDocument>('VideoProgress', VideoProgressSchema);
