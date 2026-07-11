import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Tenant } from '@menticx/db';
import {
  RegisterSchema,
  LoginSchema,
  UserRole,
  successResponse,
  errorResponse,
} from '@menticx/shared';
import { validateEnv } from '../config/env';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate } from '../middleware/auth';
import { redisClient } from '../services/redis';
import { v4 as uuidv4 } from 'uuid';

const router: Router = Router();

// Helper: generate JWT pair
function generateTokens(
  payload: { userId: string; tenant_id: string; role: UserRole; email: string },
  env: ReturnType<typeof validateEnv>
) {
  const accessToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(
    { userId: payload.userId, jti: uuidv4() },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  return { accessToken, refreshToken };
}

/**
 * POST /api/auth/register
 * Student registration — scoped to a specific tenant (academy)
 */
router.post(
  '/register',
  tenantGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const env = validateEnv();
      const body = RegisterSchema.parse(req.body);
      const tenantId = req.tenantId!;

      // Check if email already exists IN THIS TENANT
      const existing = await User.findOne({ tenant_id: tenantId, email: body.email });
      if (existing) {
        res.status(409).json(errorResponse('Email already registered', 'EMAIL_EXISTS'));
        return;
      }

      const passwordHash = await bcrypt.hash(body.password, 12);

      const user = await User.create({
        tenant_id: tenantId,
        email: body.email,
        name: body.name,
        passwordHash,
        role: UserRole.STUDENT,
      });

      const tokens = generateTokens(
        { userId: user._id.toString(), tenant_id: tenantId, role: UserRole.STUDENT, email: user.email },
        env
      );

      // Store refresh token in Redis (key: refresh:<jti>)
      await redisClient.setex(`refresh:${user._id}`, 7 * 24 * 60 * 60, tokens.refreshToken);

      res.status(201).json(
        successResponse(
          {
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
            ...tokens,
          },
          'Registration successful'
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/login
 * Scoped login — works for both students and academy owners within a tenant
 */
router.post(
  '/login',
  tenantGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const env = validateEnv();
      const body = LoginSchema.parse(req.body);
      const tenantId = req.tenantId!;

      const user = await User.findOne({ tenant_id: tenantId, email: body.email }).select(
        '+passwordHash'
      );

      if (!user || !user.isActive) {
        res.status(401).json(errorResponse('Invalid credentials', 'INVALID_CREDENTIALS'));
        return;
      }

      const isMatch = await bcrypt.compare(body.password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json(errorResponse('Invalid credentials', 'INVALID_CREDENTIALS'));
        return;
      }

      const tokens = generateTokens(
        {
          userId: user._id.toString(),
          tenant_id: tenantId,
          role: user.role as UserRole,
          email: user.email,
        },
        env
      );

      await redisClient.setex(`refresh:${user._id}`, 7 * 24 * 60 * 60, tokens.refreshToken);

      // Update last login
      await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() });

      res.json(
        successResponse(
          {
            user: {
              _id: user._id,
              name: user.name,
              email: user.email,
              role: user.role,
              avatarUrl: user.avatarUrl,
            },
            ...tokens,
          },
          'Login successful'
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/refresh
 * Exchange refresh token for new access token
 */
router.post(
  '/refresh',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const env = validateEnv();
      const { refreshToken } = req.body as { refreshToken: string };

      if (!refreshToken) {
        res.status(400).json(errorResponse('Refresh token required', 'MISSING_TOKEN'));
        return;
      }

      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        userId: string;
        jti: string;
      };

      const stored = await redisClient.get(`refresh:${decoded.userId}`);
      if (!stored) {
        res.status(401).json(errorResponse('Refresh token expired or revoked', 'TOKEN_REVOKED'));
        return;
      }

      const user = await User.findById(decoded.userId);
      if (!user || !user.isActive) {
        res.status(401).json(errorResponse('User not found or inactive', 'USER_INACTIVE'));
        return;
      }

      const tokens = generateTokens(
        {
          userId: user._id.toString(),
          tenant_id: user.tenant_id.toString(),
          role: user.role as UserRole,
          email: user.email,
        },
        env
      );

      await redisClient.setex(`refresh:${user._id}`, 7 * 24 * 60 * 60, tokens.refreshToken);

      res.json(successResponse(tokens));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/logout
 * Revoke refresh token from Redis
 */
router.post(
  '/logout',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await redisClient.del(`refresh:${req.userId}`);
      res.json(successResponse(null, 'Logged out successfully'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get(
  '/me',
  tenantGuard,
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findOne({
        _id: req.userId,
        tenant_id: req.tenantId,
      }).select('-passwordHash');

      if (!user) {
        res.status(404).json(errorResponse('User not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(user));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
