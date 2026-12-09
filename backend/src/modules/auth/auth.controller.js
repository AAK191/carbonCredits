import * as authService from './auth.service.js';
import { activateAuditorInvite, getInvitePreview } from '../auditors/auditorInvite.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { setSessionCookie, clearSessionCookie } from '../../utils/session.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerUser(req.body);
  setSessionCookie(res, token);
  sendSuccess(res, 201, 'Registration successful', { user, token });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body);
  setSessionCookie(res, token);
  sendSuccess(res, 200, 'Login successful', { user, token });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.revokeAllSessions(req.user._id);
  clearSessionCookie(res);
  sendSuccess(res, 200, 'Logged out successfully');
});

export const me = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Current user retrieved', { user: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body);
  sendSuccess(res, 200, 'Profile updated', { user });
});

// Returns the state of an invitation link without consuming it.
export const previewAuditorInvite = asyncHandler(async (req, res) => {
  const info = await getInvitePreview(String(req.query.token ?? ''));
  sendSuccess(res, 200, 'Invitation status', info);
});

// Activation does not sign the auditor in. This keeps any admin session in the
// same browser intact, and the auditor signs in separately with the password they just set.
export const acceptAuditorInvite = asyncHandler(async (req, res) => {
  const user = await activateAuditorInvite(req.body);
  sendSuccess(res, 201, 'Account activated. Sign in with your email and password.', {
    email: user.email,
    name: user.name,
  });
});