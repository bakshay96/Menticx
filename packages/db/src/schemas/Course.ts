import { Schema, model, models, Document, Types } from 'mongoose';

export interface CourseDocument extends Document {
  tenant_id: Types.ObjectId;
  title: string;
  description: string;
  thumbnailUrl?: string;
  thumbnailS3Key?: string;
  price: number;
  currency: string;
  isPublished: boolean;
  subjectIds: Types.ObjectId[];
  tags: string[];
  createdBy: Types.ObjectId;
  enrollmentCount: number;
  totalDurationSeconds: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  requirements: string[];
  whatYouLearn: string[];
  teacherId?: Types.ObjectId;
}

const CourseSchema = new Schema<CourseDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 10000 },
    thumbnailUrl: String,
    thumbnailS3Key: String,
    price: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, default: 'inr', lowercase: true },
    isPublished: { type: Boolean, default: false },
    subjectIds: [{ type: Schema.Types.ObjectId, ref: 'Subject' }],
    tags: [{ type: String, maxlength: 50 }],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    enrollmentCount: { type: Number, default: 0 },
    totalDurationSeconds: { type: Number, default: 0 },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    language: { type: String, default: 'en' },
    requirements: [String],
    whatYouLearn: [String],
  },
  { timestamps: true }
);

CourseSchema.index({ tenant_id: 1, isPublished: 1 });
CourseSchema.index({ tenant_id: 1, createdBy: 1 });
CourseSchema.index({ tenant_id: 1, tags: 1 });
CourseSchema.index({ tenant_id: 1, price: 1 });

export const Course = models.Course || model<CourseDocument>('Course', CourseSchema);
