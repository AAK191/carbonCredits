import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { SESSION_COOKIE, clearSessionCookie } from '../utils/session.js';
import { assertAuditorAccess } from '../modules/auditors/auditorAccess.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const viaCookie = Boolean(cookieToken);
  const token = cookieToken || bearerToken;

  const expireCookie = () => {
    if (viaCookie) {
      clearSessionCookie(res);
    }
  };

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  // State-changing requests authenticated via cookie must carry a matching CSRF header.
  if (viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const csrfCookie = req.cookies?.cb_csrf;
    const csrfHeader = req.get('x-csrf-token');
    if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
      throw new ApiError(403, 'Invalid or missing CSRF token');
    }
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    expireCookie();
    throw new ApiError(401, 'Session expired or invalid. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    expireCookie();
    throw new ApiError(401, 'Account not found or inactive');
  }
  
    // Auditor access is re-checked on every request, so suspending an auditor or
  // an organization takes effect immediately, not at the next login.
  if (user.role === 'AUDITOR') {
    await assertAuditorAccess(user);
  }

  if ((payload.v ?? 0) !== (user.tokenVersion ?? 0)) {
    expireCookie();
    throw new ApiError(401, 'Session has ended. Please log in again.');
  }

  req.user = user;
  req.authViaCookie = viaCookie;
  next();
});

export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  return next();
};


export const requireApproved = (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (req.user.role === 'AUDITOR') {
    if (!req.user.isActive) {
      return next(new ApiError(403, 'Your auditor account is suspended'));
    }
    return next();
  }
  if (req.user.approvalStatus !== 'APPROVED') {
    return next(new ApiError(403, 'Account pending approval'));
  }
  next();
};