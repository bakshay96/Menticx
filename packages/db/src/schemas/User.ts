import { Schema, model, models, Document, Types } from 'mongoose';
import { UserRole } from '@menticx/shared';

export interface UserDocument extends Document {
  tenant_id: Types.ObjectId;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  avatarUrl?: string;
  avatarS3Key?: string;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  isActive: boolean;
  stripeCustomerId?: string;
  lastLoginAt?: Date;
  enrolledCourseIds: Types.ObjectId[];
  // Teacher-specific fields
  bio?: string;
  phone?: string;
  designation?: string;          // e.g. "Physics Expert", "Senior Mentor"
  assignedCourseIds: Types.ObjectId[];  // courses this teacher manages
  invitedBy?: Types.ObjectId;    // academy owner who added this teacher
}

const UserSchema = new Schema<UserDocument>(
  {
    // CRITICAL: tenant_id scopes every user to a single academy
    tenant_id: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.STUDENT,
    },
    avatarUrl: String,
    avatarS3Key: String,
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    isActive: { type: Boolean, default: true },
    stripeCustomerId: String,
    lastLoginAt: Date,
    enrolledCourseIds: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
    // Teacher fields
    bio: { type: String, maxlength: 2000 },
    phone: { type: String, maxlength: 20 },
    designation: { type: String, maxlength: 100 },
    assignedCourseIds: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// CRITICAL: Unique email is SCOPED to tenant — same email CAN exist in different tenants
UserSchema.index({ tenant_id: 1, email: 1 }, { unique: true });
UserSchema.index({ tenant_id: 1, role: 1 });
UserSchema.index({ tenant_id: 1, isActive: 1 });

export const User = models.User || model<UserDocument>('User', UserSchema);
