import { Schema, model, models, Document, Types } from 'mongoose';
import { SubscriptionPlan } from '@menticx/shared';

export interface TenantDocument extends Document {
  slug: string;
  name: string;
  ownerId: Types.ObjectId;
  branding: {
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    bannerUrl?: string;
    tagline?: string;
    footerText?: string;
  };
  stripeAccountId?: string;
  stripeOnboardingComplete: boolean;
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt?: Date;
  customDomain?: string;
  isActive: boolean;
  maxCourses: number;
  maxStudents: number;
  storageQuotaBytes: number;
  usedStorageBytes: number;
  razorpayPayoutDetails?: {
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    upiId?: string;
    isSetupComplete: boolean;
  };
}

const TenantSchema = new Schema<TenantDocument>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]{3,50}$/,
    },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    branding: {
      logoUrl: String,
      faviconUrl: String,
      primaryColor: { type: String, default: '#6366f1' },
      secondaryColor: { type: String, default: '#8b5cf6' },
      accentColor: { type: String, default: '#06b6d4' },
      bannerUrl: String,
      tagline: { type: String, maxlength: 300 },
      footerText: { type: String, maxlength: 500 },
    },
    stripeAccountId: String,
    stripeOnboardingComplete: { type: Boolean, default: false },
    subscriptionPlan: {
      type: String,
      enum: Object.values(SubscriptionPlan),
      default: SubscriptionPlan.FREE,
    },
    subscriptionExpiresAt: Date,
    customDomain: { type: String, lowercase: true },
    isActive: { type: Boolean, default: true },
    maxCourses: { type: Number, default: 5 },
    maxStudents: { type: Number, default: 100 },
    storageQuotaBytes: { type: Number, default: 5 * 1024 * 1024 * 1024 }, // 5GB
    usedStorageBytes: { type: Number, default: 0 },
    razorpayPayoutDetails: {
      accountNumber: String,
      ifscCode: String,
      accountHolderName: String,
      upiId: String,
      isSetupComplete: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// Indexes for fast subdomain resolution (cached in Redis, but DB fallback)
TenantSchema.index({ slug: 1 }, { unique: true });
TenantSchema.index({ customDomain: 1 }, { sparse: true });
TenantSchema.index({ ownerId: 1 });
TenantSchema.index({ isActive: 1 });

export const Tenant = models.Tenant || model<TenantDocument>('Tenant', TenantSchema);
