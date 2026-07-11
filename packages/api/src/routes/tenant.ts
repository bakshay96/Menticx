import { Router, Request, Response, NextFunction } from 'express';
import { Tenant, User, Course, Order } from '@menticx/db';
import mongoose from 'mongoose';
import { OrderStatus, UserRole, SubscriptionPlan, successResponse, errorResponse } from '@menticx/shared';
import { authenticate, authorize } from '../middleware/auth';
import {
  createConnectAccount,
  createConnectAccountLink,
  getConnectAccount,
} from '../services/stripe';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

const router: Router = Router();

const OnboardTenantSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/),
  ownerName: z.string().min(2).max(100),
  ownerEmail: z.string().email(),
  ownerPassword: z.string().min(8).max(72),
});

// POST /api/tenants/onboard — Public academy registration
router.post('/onboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = OnboardTenantSchema.parse(req.body);

    // Check if slug is taken
    const existingTenant = await Tenant.findOne({ slug: body.slug });
    if (existingTenant) {
      res.status(409).json(errorResponse('Academy subdomain slug is already taken', 'SLUG_TAKEN'));
      return;
    }

    // Check if user email already exists
    const existingUser = await User.findOne({ email: body.ownerEmail });
    if (existingUser) {
      res.status(409).json(errorResponse('Email address is already registered', 'EMAIL_TAKEN'));
      return;
    }

    // Pre-generate IDs to resolve cross-dependency validation
    const tenantId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();

    // Create Tenant first
    const tenant = await Tenant.create({
      _id: tenantId,
      ownerId: ownerId,
      slug: body.slug,
      name: body.name,
      branding: {
        primaryColor: '#6366f1',
        secondaryColor: '#8b5cf6',
        accentColor: '#06b6d4',
        logoUrl: '',
        faviconUrl: '',
        bannerUrl: '',
        tagline: 'Empowering future minds',
        footerText: `© ${new Date().getFullYear()} ${body.name}. All rights reserved.`
      },
      subscriptionPlan: SubscriptionPlan.FREE,
      isActive: true,
      maxCourses: 5,
      maxStudents: 50,
      storageQuotaBytes: 10 * 1024 * 1024 * 1024 // 10 GB
    });

    // Create Owner User
    const passwordHash = await bcrypt.hash(body.ownerPassword, 12);
    const user = await User.create({
      _id: ownerId,
      tenant_id: tenantId,
      name: body.ownerName,
      email: body.ownerEmail,
      passwordHash,
      role: UserRole.ACADEMY_OWNER,
      isEmailVerified: true,
      isActive: true
    });

    res.status(201).json(successResponse({ tenant, owner: { _id: user._id, name: user.name, email: user.email } }, 'Academy onboarded successfully!'));
  } catch (err) {
    next(err);
  }
});

// Tenant self-management routes (for Academy Owner)
const UpdateBrandingSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  branding: z.object({
    logoUrl: z.string().url().optional(),
    faviconUrl: z.string().url().optional(),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    bannerUrl: z.string().url().optional(),
    tagline: z.string().max(300).optional(),
    footerText: z.string().max(500).optional(),
  }).optional(),
});

// GET /api/tenants/me — Academy Owner gets their own tenant info
router.get('/me', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.userId);
      const tenant = await Tenant.findOne({ ownerId: req.userId });
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant));
    } catch (err) { next(err); }
  }
);

// PATCH /api/tenants/me — Update branding
router.patch('/me', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = UpdateBrandingSchema.parse(req.body);
      const tenant = await Tenant.findOneAndUpdate(
        { ownerId: req.userId },
        { $set: body },
        { new: true }
      );
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant, 'Branding updated'));
    } catch (err) { next(err); }
  }
);

// POST /api/tenants/stripe/connect — Initiate Stripe Connect onboarding
router.post('/stripe/connect', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenant = await Tenant.findOne({ ownerId: req.userId });
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }

      const user = await User.findById(req.userId);
      if (!user) { res.status(404).json(errorResponse('User not found')); return; }

      // Create Connect account if not already created
      let accountId = tenant.stripeAccountId;
      if (!accountId) {
        accountId = await createConnectAccount(user.email);
        await Tenant.findByIdAndUpdate(tenant._id, { stripeAccountId: accountId });
      }

      const baseDomain = process.env.BASE_DOMAIN || 'academyos.com';
      const onboardingUrl = await createConnectAccountLink({
        accountId,
        refreshUrl: `https://${tenant.slug}.${baseDomain}/dashboard/stripe/refresh`,
        returnUrl: `https://${tenant.slug}.${baseDomain}/dashboard/stripe/complete`,
      });

      res.json(successResponse({ onboardingUrl }));
    } catch (err) { next(err); }
  }
);

// GET /api/tenants/razorpay/payout — Get Razorpay payout details
router.get('/razorpay/payout', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tenant = await Tenant.findOne({ ownerId: req.userId });
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant.razorpayPayoutDetails || { isSetupComplete: false }));
    } catch (err) { next(err); }
  }
);

// POST /api/tenants/razorpay/payout — Save/update Razorpay payout details
const SaveRazorpayPayoutSchema = z.object({
  accountNumber: z.string().max(30).optional().nullable(),
  ifscCode: z.string().max(15).optional().nullable(),
  accountHolderName: z.string().max(100).optional().nullable(),
  upiId: z.string().max(50).optional().nullable(),
});

router.post('/razorpay/payout', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = SaveRazorpayPayoutSchema.parse(req.body);
      const isSetupComplete = !!(body.upiId || (body.accountNumber && body.ifscCode && body.accountHolderName));

      const tenant = await Tenant.findOneAndUpdate(
        { ownerId: req.userId },
        {
          $set: {
            razorpayPayoutDetails: {
              ...body,
              isSetupComplete,
            },
          },
        },
        { new: true }
      );
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant.razorpayPayoutDetails, 'Razorpay settlement details updated'));
    } catch (err) { next(err); }
  }
);

// Public: GET /api/tenants/:slug — For Next.js middleware to resolve tenant branding
router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenant = await Tenant.findOne({ slug: req.params.slug, isActive: true })
      .select('slug name branding subscriptionPlan');

    if (!tenant) { res.status(404).json(errorResponse('Academy not found')); return; }
    res.json(successResponse(tenant));
  } catch (err) { next(err); }
});

export default router;
