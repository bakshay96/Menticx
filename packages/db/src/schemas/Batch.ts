import { Schema, model, models, Document, Types } from 'mongoose';

export interface BatchCourseEntry {
  courseId: Types.ObjectId;
  addedAt: Date;
  expiryDays?: number; // null = no expiry
}

export interface BatchDocument extends Document {
  tenant_id: Types.ObjectId;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  price: number;
  currency: string;
  courses: BatchCourseEntry[];
  tags: string[];
  isPublished: boolean;
  createdBy: Types.ObjectId;
  enrollmentCount: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  whatYouLearn: string[];
  discountPrice?: number;        // in paise (null = no discount)
  discountStartDate?: Date;
  discountEndDate?: Date;
}

const BatchCourseEntrySchema = new Schema<BatchCourseEntry>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    addedAt: { type: Date, default: Date.now },
    expiryDays: { type: Number, default: null }, // null = lifetime access
  },
  { _id: false }
);

const BatchSchema = new Schema<BatchDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, maxlength: 10000 },
    thumbnailUrl: String,
    price: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, default: 'inr', lowercase: true },
    courses: [BatchCourseEntrySchema],
    tags: [{ type: String, maxlength: 50 }],
    isPublished: { type: Boolean, default: false },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    enrollmentCount: { type: Number, default: 0 },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    language: { type: String, default: 'en' },
    whatYouLearn: [String],
    discountPrice: { type: Number, default: null },
    discountStartDate: { type: Date, default: null },
    discountEndDate: { type: Date, default: null },
  },
  { timestamps: true }
);

BatchSchema.index({ tenant_id: 1, isPublished: 1 });
BatchSchema.index({ tenant_id: 1, createdBy: 1 });

export const Batch = models.Batch || model<BatchDocument>('Batch', BatchSchema);
