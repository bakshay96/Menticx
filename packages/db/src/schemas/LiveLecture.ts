import { Schema, model, models, Document, Types } from 'mongoose';

export interface LiveLectureDocument extends Document {
  tenant_id: Types.ObjectId;
  courseId: Types.ObjectId;
  title: string;
  description?: string;
  scheduledAt: Date;
  durationMinutes: number;
  meetUrl: string;
  recordingS3Key?: string;
  recordingHlsUrl?: string;
  isPublished: boolean;
  attendeeIds: Types.ObjectId[];
  notificationSent: boolean;
}

const LiveLectureSchema = new Schema<LiveLectureDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, maxlength: 5000 },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 60 },
    meetUrl: { type: String, required: true },
    recordingS3Key: String,
    recordingHlsUrl: String,
    isPublished: { type: Boolean, default: true },
    attendeeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    notificationSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

LiveLectureSchema.index({ tenant_id: 1, courseId: 1, scheduledAt: 1 });
LiveLectureSchema.index({ tenant_id: 1, scheduledAt: 1 });

export const LiveLecture =
  models.LiveLecture || model<LiveLectureDocument>('LiveLecture', LiveLectureSchema);
