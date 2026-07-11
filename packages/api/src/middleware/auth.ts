import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole, errorResponse } from '@menticx/shared';
import { validateEnv } from '../config/env';

interface JWTPayload {
  userId: string;
  tenant_id: string;
  role: UserRole;
  email: string;
}

/**
 * authenticate — verifies JWT and attaches userId + role to req.
 * MUST be used after tenantGuard on all protected routes.
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const env = validateEnv();
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json(errorResponse('No token provided', 'UNAUTHORIZED'));
      return;
    }

    const token = authHeader.slice(7);

    const decoded = jwt.verify(token, env.JWT_SECRET) as JWTPayload;

    // CRITICAL: Ensure the JWT's tenant_id matches the resolved tenant
    if (req.tenantId && decoded.tenant_id !== req.tenantId) {
      res.status(403).json(
        errorResponse('Token does not belong to this tenant', 'TENANT_MISMATCH')
      );
      return;
    }

    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json(errorResponse('Token expired', 'TOKEN_EXPIRED'));
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      res.status(401).json(errorResponse('Invalid token', 'INVALID_TOKEN'));
      return;
    }
    next(err);
  }
}

/**
 * authorize — role-based access control guard.
 * Usage: authorize(UserRole.ACADEMY_OWNER)
 */
export function authorize(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.userRole || !roles.includes(req.userRole as UserRole)) {
      res.status(403).json(
        errorResponse(
          `Access denied. Required role(s): ${roles.join(', ')}`,
          'FORBIDDEN'
        )
      );
      return;
    }
    next();
  };
}

/**
 * optionalAuth — attaches user if token present, continues either way.
 * Used for public course pages that show extra info to logged-in users.
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const env = validateEnv();
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      const decoded = jwt.verify(token, env.JWT_SECRET) as JWTPayload;
      req.userId = decoded.userId;
      req.userRole = decoded.role;
    }
  } catch {
    // Silently ignore — optionalAuth never blocks
  }
  next();
}
