// ============================================================
// @menticx/shared — Central TypeScript Types & Zod Schemas
// ============================================================

import { z } from 'zod';

// ── Role Enum ────────────────────────────────────────────────
export enum UserRole {
  PLATFORM_ADMIN = 'platform_admin',
  ACADEMY_OWNER = 'academy_owner',
  TEACHER = 'teacher',
  STUDENT = 'student',
}

// ── Subscription Plans ───────────────────────────────────────
export enum SubscriptionPlan {
  FREE = 'free',
  STARTER = 'starter',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

// ── Tenant Branding ──────────────────────────────────────────
export interface TenantBranding {
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;    // hex e.g. "#6366f1"
  secondaryColor: string;
  accentColor: string;
  bannerUrl?: string;
  tagline?: string;
  footerText?: string;
}

// ── Tenant (Academy) ─────────────────────────────────────────
export interface ITenant {
  _id: string;
  slug: string;               // e.g. "johns-academy"
  name: string;               // "John's Academy"
  ownerId: string;
  branding: TenantBranding;
  stripeAccountId?: string;   // Stripe Connect account
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt?: Date;
  customDomain?: string;
  isActive: boolean;
  maxCourses: number;
  maxStudents: number;
  storageQuotaBytes: number;
  createdAt: Date;
  updatedAt: Date;
}

// ── User ─────────────────────────────────────────────────────
export interface IUser {
  _id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  stripeCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Course ───────────────────────────────────────────────────
export interface ICourse {
  _id: string;
  tenant_id: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  price: number;             // in smallest currency unit (paise for INR)
  currency: string;          // "inr" | "usd"
  isPublished: boolean;
  subjectIds: string[];
  tags: string[];
  createdBy: string;         // userId of academy owner
  enrollmentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// ── Subject (Lesson/Chapter) ──────────────────────────────────
export interface ISubject {
  _id: string;
  tenant_id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  s3RawKey?: string;         // raw uploaded video key
  hlsUrl?: string;           // CloudFront signed base URL
  duration?: number;         // seconds
  isPublished: boolean;
  isFree: boolean;           // preview lesson
  createdAt: Date;
  updatedAt: Date;
}

// ── MCQ Question ─────────────────────────────────────────────
export interface IMCQOption {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface IMCQQuestion {
  _id: string;
  questionText: string;
  options: IMCQOption[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  marks: number;
  explanation?: string;
}

// ── Test ─────────────────────────────────────────────────────
export interface ITest {
  _id: string;
  tenant_id: string;
  courseId: string;
  subjectId?: string;        // optional — can be course-level test
  title: string;
  questions: IMCQQuestion[];
  totalMarks: number;
  passMark: number;          // percentage e.g. 60
  timeLimitMinutes?: number;
  maxAttempts: number;       // 0 = unlimited
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ── Test Attempt ─────────────────────────────────────────────
export interface IAnswerRecord {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  isCorrect: boolean;
  marksAwarded: number;
}

export interface ITestAttempt {
  _id: string;
  tenant_id: string;
  testId: string;
  studentId: string;
  answers: IAnswerRecord[];
  score: number;             // total marks obtained
  percentage: number;
  isPassed: boolean;
  timeTakenSeconds: number;
  attemptNumber: number;
  submittedAt: Date;
  createdAt: Date;
}

// ── Order ─────────────────────────────────────────────────────
export enum OrderStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export interface IOrder {
  _id: string;
  tenant_id: string;
  studentId: string;
  courseId: string;
  amount: number;
  currency: string;
  platformFee: number;
  teacherEarnings: number;
  stripePaymentIntentId: string;
  stripeTransferId?: string;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

// ── Query (Student Doubts) ────────────────────────────────────
export enum QueryStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
}

export interface IQueryReply {
  _id: string;
  senderId: string;         // teacher or student userId
  message: string;
  attachmentUrl?: string;   // S3 URL for PDF result
  createdAt: Date;
}

export interface IQuery {
  _id: string;
  tenant_id: string;
  studentId: string;
  courseId: string;
  subjectId?: string;
  title: string;
  message: string;
  attachmentUrl?: string;
  status: QueryStatus;
  replies: IQueryReply[];
  createdAt: Date;
  updatedAt: Date;
}

// ── Live Lecture ──────────────────────────────────────────────
export interface ILiveLecture {
  _id: string;
  tenant_id: string;
  courseId: string;
  title: string;
  description?: string;
  scheduledAt: Date;
  durationMinutes: number;
  meetUrl: string;           // Zoom/Google Meet/Daily.co embed URL
  recordingS3Key?: string;
  recordingHlsUrl?: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ── Video Progress ────────────────────────────────────────────
export interface IVideoProgress {
  _id: string;
  tenant_id: string;
  studentId: string;
  subjectId: string;
  watchedSeconds: number;
  totalSeconds: number;
  completionPercent: number;
  isCompleted: boolean;
  lastWatchedAt: Date;
}

// ── Zod Validation Schemas ────────────────────────────────────
export const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const CreateCourseSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  price: z.number().min(0),
  currency: z.enum(['inr', 'usd']).default('inr'),
  tags: z.array(z.string()).max(10).default([]),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  language: z.string().default('en'),
  requirements: z.array(z.string()).default([]),
  whatYouLearn: z.array(z.string()).default([]),
  thumbnailUrl: z.string().url().optional(),
  teacherId: z.string().nullable().optional(),
});

export const CreateSubjectSchema = z.object({
  courseId: z.string(),
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  order: z.number().int().min(0),
  isFree: z.boolean().default(false),
});

export const MCQQuestionSchema = z.object({
  questionText: z.string().min(5),
  options: z.array(
    z.object({
      label: z.enum(['A', 'B', 'C', 'D']),
      text: z.string().min(1),
    })
  ).length(4),
  correctAnswer: z.enum(['A', 'B', 'C', 'D']),
  marks: z.number().int().min(1).default(1),
  explanation: z.string().max(1000).optional(),
});

export const CreateTestSchema = z.object({
  courseId: z.string(),
  subjectId: z.string().optional(),
  title: z.string().min(3).max(200),
  questions: z.array(MCQQuestionSchema).min(1).max(200),
  passMark: z.number().min(1).max(100),
  timeLimitMinutes: z.number().int().min(1).optional(),
  maxAttempts: z.number().int().min(0).default(0),
});

export const SubmitTestSchema = z.object({
  testId: z.string(),
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedOption: z.enum(['A', 'B', 'C', 'D']).nullable(),
    })
  ),
  timeTakenSeconds: z.number().int().min(0),
});

export const CreateQuerySchema = z.object({
  courseId: z.string(),
  subjectId: z.string().optional(),
  title: z.string().min(5).max(200),
  message: z.string().min(10).max(5000),
});

export const ReplyQuerySchema = z.object({
  message: z.string().min(1).max(5000),
  attachmentUrl: z.string().url().optional(),
});

// ── API Response Helpers ──────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
  details?: unknown;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function successResponse<T>(data: T, message?: string): ApiSuccess<T> {
  return { success: true, data, message };
}

export function errorResponse(error: string, code?: string, details?: unknown): ApiError {
  return { success: false, error, code, details };
}

// ── Pagination ────────────────────────────────────────────────
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function paginate<T>(
  items: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);
  return {
    items,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
