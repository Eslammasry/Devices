import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/security.ts';
import { getUserById, type PublicUser, syncFirebaseUser } from '../db/queries.ts';

export interface AuthRequest extends Request {
  authUser?: PublicUser;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Empty token' });
  }

  // 1. Verify custom server-signed session token
  const session = verifySessionToken(token);
  if (session) {
    try {
      const user = await getUserById(session.userId);
      if (!user) {
        return res.status(401).json({ error: 'Unauthorized: Account no longer active' });
      }
      req.authUser = user;
      return next();
    } catch {
      return res.status(500).json({ error: 'Failed to verify session' });
    }
  }

  // 2. Verify Firebase ID Token (Google Sign-In)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const user = await syncFirebaseUser(decoded.uid, decoded.email, decoded.name);
    req.authUser = user;
    return next();
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_GOOGLE_ACCOUNT') {
      return res.status(403).json({
        error: 'Access denied. Only authorized warehouse employees can access AMANAH.',
      });
    }
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.authUser || req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator permission required' });
  }
  return next();
};
