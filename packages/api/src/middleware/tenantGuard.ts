import { Request, Response, NextFunction } from 'express';
import { Tenant, TenantDocument, User } from '@menticx/db';
import { redisClient } from '../services/redis';
import { errorResponse } from '@menticx/shared';
import jwt from 'jsonwebtoken';
import { validateEnv } from '../config/env';

// Augment Express Request to carry tenant + user context
declare global {
  namespace Express {
    interface Request {
      tenant?: TenantDocument;
      tenantId?: string;
      userId?: string;
      userRole?: string;
    }
  }
}

const TENANT_CACHE_TTL = 300; // 5 minutes in Redis

/**
 * tenantGuard — resolves the tenant from the x-tenant-id header
 * (set by the Next.js middleware after subdomain resolution).
 * Also accepts ?tenant_slug= query param for non-browser clients.
 *
 * MUST be applied to all protected routes.
 */
export async function tenantGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let tenantId = req.headers['x-tenant-id'] as string | undefined;
    let tenantSlug = req.headers['x-tenant-slug'] as string | undefined;

    // Resolve tenantSlug from Referer or Origin headers if missing
    if (!tenantId && !tenantSlug) {
      const referer = req.headers.referer || (req.headers.origin as string | undefined);
      if (referer) {
        try {
          const refUrl = new URL(referer);
          const hostname = refUrl.hostname;
          const parts = hostname.split('.');
          if (parts.length >= 2 && parts[0] !== 'localhost' && parts[0] !== 'www' && parts[0] !== 'admin') {
            tenantSlug = parts[0].toLowerCase();
          }
        } catch (err) {
          // ignore
        }
      }
    }

    // 1. Detect if it's the platform admin logging in or making calls from the root domain
    const authHeader = req.headers['authorization'];
    if (!tenantId && !tenantSlug && authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.decode(token) as { tenant_id: string; role: string } | null;
        if (decoded && decoded.tenant_id) {
          tenantId = decoded.tenant_id;
        }
      } catch (err) {
        // ignore and let standard auth handle
      }
    }

    const email = req.body?.email as string | undefined;
    if (!tenantId && !tenantSlug && email) {
      if (email === 'admin@academyos.com') {
        tenantId = '000000000000000000000000';
      } else {
        // Resolve tenant_id dynamically from user document if email matches
        const user = await User.findOne({ email });
        if (user && user.tenant_id) {
          tenantId = user.tenant_id.toString();
        }
      }
    }

    // 2. Platform Admin System bypass
    if (tenantId === '000000000000000000000000') {
      req.tenantId = '000000000000000000000000';
      // Create a mock tenant document for downstream checks
      req.tenant = {
        _id: '000000000000000000000000',
        slug: 'admin',
        name: 'Platform Administration',
        isActive: true,
        branding: {
          primaryColor: '#ef4444',
          secondaryColor: '#1e1b4b',
          accentColor: '#f59e0b'
        }
      } as any;
      next();
      return;
    }

    if (!tenantId && !tenantSlug) {
      const isRegister = req.path.includes('/register') || req.originalUrl.includes('/register');
      const message = isRegister
        ? 'Student registration must occur on a specific academy subdomain (e.g., your-school.localhost:3000/register)'
        : 'Missing tenant context. Please ensure you are accessing the correct subdomain.';
      res.status(400).json(errorResponse(message, 'MISSING_TENANT'));
      return;
    }

    let tenant: TenantDocument | null = null;

    // Try Redis cache first
    const cacheKey = tenantId
      ? `tenant:id:${tenantId}`
      : `tenant:slug:${tenantSlug}`;

    const cached = await redisClient.get(cacheKey);
    if (cached) {
      tenant = JSON.parse(cached) as TenantDocument;
    } else {
      // Fetch from DB
      tenant = tenantId
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ? (await Tenant.findById(tenantId).lean()) as any as TenantDocument
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        : (await Tenant.findOne({ slug: tenantSlug }).lean()) as any as TenantDocument;

      if (tenant) {
        await redisClient.setex(cacheKey, TENANT_CACHE_TTL, JSON.stringify(tenant));
      }
    }

    if (!tenant) {
      res.status(404).json(errorResponse('Tenant not found', 'TENANT_NOT_FOUND'));
      return;
    }

    if (!tenant.isActive) {
      res.status(403).json(errorResponse('This academy is currently suspended', 'TENANT_SUSPENDED'));
      return;
    }

    // Attach tenant to request for downstream handlers
    req.tenant = tenant as TenantDocument;
    req.tenantId = tenant._id.toString();

    next();
  } catch (err) {
    next(err);
  }
}
