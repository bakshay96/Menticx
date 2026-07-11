import { Schema, model, models, Document, Types } from 'mongoose';

export interface AnswerRecordDoc {
  questionId: Types.ObjectId;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  marksAwarded: number;
}

export interface TestAttemptDocument extends Document {
  tenant_id: Types.ObjectId;
  testId: Types.ObjectId;
  courseId: Types.ObjectId;
  studentId: Types.ObjectId;
  answers: AnswerRecordDoc[];
  score: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  timeTakenSeconds: number;
  attemptNumber: number;
  submittedAt: Date;
  resultSentToStudent: boolean;
  resultPdfUrl?: string;
}

const AnswerRecordSchema = new Schema<AnswerRecordDoc>(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    selectedOption: {
      type: String,
      enum: ['A', 'B', 'C', 'D', null],
      default: null,
    },
    correctAnswer: {
      type: String,
      enum: ['A', 'B', 'C', 'D'],
      required: true,
    },
    isCorrect: { type: Boolean, required: true },
    marksAwarded: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const TestAttemptSchema = new Schema<TestAttemptDocument>(
  {
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    testId: {
      type: Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
      index: true,
    },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    answers: [AnswerRecordSchema],
    score: { type: Number, required: true, min: 0 },
    totalMarks: { type: Number, required: true },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    isPassed: { type: Boolean, required: true },
    timeTakenSeconds: { type: Number, default: 0 },
    attemptNumber: { type: Number, required: true, min: 1 },
    submittedAt: { type: Date, default: Date.now },
    resultSentToStudent: { type: Boolean, default: false },
    resultPdfUrl: String,
  },
  { timestamps: true }
);

TestAttemptSchema.index({ tenant_id: 1, testId: 1, studentId: 1 });
TestAttemptSchema.index({ tenant_id: 1, studentId: 1 });
TestAttemptSchema.index({ tenant_id: 1, courseId: 1 });

export const TestAttempt =
  models.TestAttempt || model<TestAttemptDocument>('TestAttempt', TestAttemptSchema);
