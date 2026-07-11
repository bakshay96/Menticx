import { Schema, model, models, Document, Types } from 'mongoose';

export interface MCQQuestionDoc {
  _id: Types.ObjectId;
  questionText: string;
  options: Array<{ label: 'A' | 'B' | 'C' | 'D'; text: string }>;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  marks: number;
  explanation?: string;
}

export interface TestDocument extends Document {
  tenant_id: Types.ObjectId;
  courseId: Types.ObjectId;
  subjectId?: Types.ObjectId;
  title: string;
  instructions?: string;
  questions: MCQQuestionDoc[];
  totalMarks: number;
  passMark: number;          // percentage
  timeLimitMinutes?: number;
  maxAttempts: number;       // 0 = unlimited
  isPublished: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultImmediately: boolean;
  pdfReferenceUrl?: string;  // uploaded PDF reference
}

const MCQOptionSchema = new Schema(
  {
    label: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
    text: { type: String, required: true, maxlength: 1000 },
  },
  { _id: false }
);

const MCQQuestionSchema = new Schema<MCQQuestionDoc>({
  questionText: { type: String, required: true, maxlength: 2000 },
  options: {
    type: [MCQOptionSchema],
    validate: {
      validator: (opts: unknown[]) => opts.length === 4,
      message: 'Each question must have exactly 4 options',
    },
  },
  correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
  marks: { type: Number, default: 1, min: 1 },
  explanation: { type: String, maxlength: 2000 },
});

const TestSchema = new Schema<TestDocument>(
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
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    instructions: { type: String, maxlength: 2000 },
    questions: { type: [MCQQuestionSchema], required: true },
    totalMarks: { type: Number, required: true, min: 1 },
    passMark: { type: Number, required: true, min: 1, max: 100 },
    timeLimitMinutes: Number,
    maxAttempts: { type: Number, default: 0 },   // 0 = unlimited
    isPublished: { type: Boolean, default: false },
    shuffleQuestions: { type: Boolean, default: false },
    shuffleOptions: { type: Boolean, default: false },
    showResultImmediately: { type: Boolean, default: true },
    pdfReferenceUrl: String,
  },
  { timestamps: true }
);

// Computed field: auto-calculate totalMarks before saving
TestSchema.pre('save', function (next) {
  if (this.questions?.length > 0) {
    this.totalMarks = this.questions.reduce((sum, q) => sum + q.marks, 0);
  }
  next();
});

TestSchema.index({ tenant_id: 1, courseId: 1 });
TestSchema.index({ tenant_id: 1, isPublished: 1 });

export const Test = models.Test || model<TestDocument>('Test', TestSchema);
