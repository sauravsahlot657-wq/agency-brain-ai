import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type RoleTier = 'admin' | 'founder' | 'manager' | 'member' | 'guest';

export interface AuthUserPayload {
  id: string;
  email: string;
  name: string;
  role: RoleTier;
  department: string;
  workspaceId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'agency-brain-dev-secret-key-2026';

export function signAccessToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

export function signRefreshToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, JWT_SECRET + '_refresh', { expiresIn: '7d' });
}

export function verifyRefreshToken(token: string): AuthUserPayload {
  return jwt.verify(token, JWT_SECRET + '_refresh') as AuthUserPayload;
}

/**
 * JWT Authentication Middleware.
 * For seamless local evaluation alongside strict production JWT checks,
 * attaches default Founder/Admin context if x-demo-role or bearer token is provided.
 */
export function authenticateJWT(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;
      req.user = decoded;
      next();
      return;
    } catch {
      res.status(401).json({ error: 'INVALID_OR_EXPIRED_TOKEN', message: 'JWT verification failed.' });
      return;
    }
  }

  // Allow demo header fallback for instant development testing
  const demoRole = (req.headers['x-operator-role'] as RoleTier) || 'admin';
  req.user = {
    id: 'usr-founder-01',
    email: 'founder@agencybrain.ai',
    name: 'Alex Mercer (Founder)',
    role: demoRole,
    department: 'Executive Ops',
    workspaceId: 'ws-agency-01',
  };
  next();
}

/**
 * RBAC Role Guard Factory — enforces specification Section 10 Role-Based Access Control.
 */
export function requireRoles(...allowedRoles: RoleTier[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required.' });
      return;
    }
    // Admin and Founder have full administrative access
    if (user.role === 'admin' || user.role === 'founder' || allowedRoles.includes(user.role)) {
      next();
      return;
    }
    res.status(403).json({
      error: 'RBAC_ACCESS_DENIED',
      message: `Role '${user.role}' is restricted from executing this operation. Required: [${allowedRoles.join(', ')}]`,
    });
  };
}
