import { Schema, model, models, Document, Types } from 'mongoose';

export interface SubjectDocument extends Document {
  tenant_id: Types.ObjectId;
  courseId: Types.ObjectId;
  title: string;
  description?: string;
  order: number;
  s3RawKey?: string;
  hlsUrl?: string;
  duration?: number;
  isPublished: boolean;
  isFree: boolean;
  videoStatus: 'none' | 'uploading' | 'processing' | 'ready' | 'failed';
  mediaConvertJobId?: string;
  thumbnailUrl?: string;
  attachmentUrls: string[];
}

const SubjectSchema = new Schema<SubjectDocument>(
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
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, maxlength: 5000 },
    order: { type: Number, required: true, default: 0 },
    s3RawKey: String,
    hlsUrl: String,           // base CloudFront URL (signed at request time)
    duration: Number,
    isPublished: { type: Boolean, default: false },
    isFree: { type: Boolean, default: false },
    videoStatus: {
      type: String,
      enum: ['none', 'uploading', 'processing', 'ready', 'failed'],
      default: 'none',
    },
    mediaConvertJobId: String,
    thumbnailUrl: String,
    attachmentUrls: [String],
  },
  { timestamps: true }
);

SubjectSchema.index({ tenant_id: 1, courseId: 1, order: 1 });
SubjectSchema.index({ tenant_id: 1, videoStatus: 1 });

export const Subject = models.Subject || model<SubjectDocument>('Subject', SubjectSchema);
