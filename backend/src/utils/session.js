import crypto from 'crypto';
import { env } from '../config/env.js';

export const SESSION_COOKIE = 'cb_session';
export const CSRF_COOKIE = 'cb_csrf';

// Keep this in step with JWT_EXPIRES_IN. The cookie lapses after one day by default.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const baseOptions = () => ({
  httpOnly: true, // JavaScript on the page cannot read the session token
  secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
  path: '/api/v1',
});

const csrfOptions = () => ({
  httpOnly: false, // Must be false so frontend JS (api.ts) can read it and send X-CSRF-Token
  secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none',
  sameSite: env.COOKIE_SAMESITE,
  path: '/',
});

export const setSessionCookie = (res, token) => {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(SESSION_COOKIE, token, { ...baseOptions(), maxAge: ONE_DAY_MS });
  res.cookie(CSRF_COOKIE, csrfToken, { ...csrfOptions(), maxAge: ONE_DAY_MS });
  return csrfToken;
};

export const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, baseOptions());
  res.clearCookie(CSRF_COOKIE, csrfOptions());
};