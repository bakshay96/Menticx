import { Schema, model, models, Document, Types } from 'mongoose';
import { QueryStatus } from '@menticx/shared';

export interface QueryReplyDoc {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  senderRole: 'student' | 'academy_owner';
  message: string;
  attachmentUrl?: string;
  attachmentType?: 'pdf' | 'image' | 'other';
  createdAt: Date;
}

export interface QueryDocument extends Document {
  tenant_id: Types.ObjectId;
  studentId: Types.ObjectId;
  courseId: Types.ObjectId;
  subjectId?: Types.ObjectId;
  title: string;
  message: string;
  attachmentUrl?: string;
  status: QueryStatus;
  replies: QueryReplyDoc[];
  resolvedAt?: Date;
  resolvedBy?: Types.ObjectId;
  linkedTestAttemptId?: Types.ObjectId;
}

const QueryReplySchema = new Schema<QueryReplyDoc>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: {
      type: String,
      enum: ['student', 'academy_owner'],
      required: true,
    },
    message: { type: String, required: true, maxlength: 10000 },
    attachmentUrl: String,
    attachmentType: { type: String, enum: ['pdf', 'image', 'other'] },
  },
  { timestamps: true }
);

const QuerySchema = new Schema<QueryDocument>(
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
      index: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    message: { type: String, required: true, maxlength: 10000 },
    attachmentUrl: String,
    status: {
      type: String,
      enum: Object.values(QueryStatus),
      default: QueryStatus.OPEN,
    },
    replies: [QueryReplySchema],
    resolvedAt: Date,
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    linkedTestAttemptId: { type: Schema.Types.ObjectId, ref: 'TestAttempt' },
  },
  { timestamps: true }
);

QuerySchema.index({ tenant_id: 1, status: 1 });
QuerySchema.index({ tenant_id: 1, studentId: 1 });
QuerySchema.index({ tenant_id: 1, courseId: 1 });

export const Query = models.Query || model<QueryDocument>('Query', QuerySchema);
