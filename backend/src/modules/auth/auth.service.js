import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { assertAuditorAccess } from '../auditors/auditorAccess.js';
import { activateAuditorInvite, getInvitePreview } from '../auditors/auditorInvite.service.js';

const PUBLIC_ROLES = ['COMPANY', 'BUYER'];

const signToken = (user) =>
  jwt.sign({ role: user.role, v: user.tokenVersion ?? 0 }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });

export const registerUser = async ({ name, email, password, role }) => {
  if (!PUBLIC_ROLES.includes(role)) {
    throw new ApiError(
      403,
      'Auditor and administrator accounts cannot be self-registered. Auditors are invited by the platform.'
    );
  }
  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash, role, approvalStatus: 'APPROVED' });
  await appendAuditEvent({
    entityType: 'USER',
    entityId: user._id,
    action: 'USER_REGISTERED',
    actorId: user._id,
    details: { role: user.role },
  });
  return { user, token: signToken(user) };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  if (user.role === 'AUDITOR') {
    try {
      await assertAuditorAccess(user);
    } catch (error) {
      await appendAuditEvent({
        entityType: 'USER',
        entityId: user._id,
        action: 'LOGIN_DENIED',
        actorId: user._id,
        details: { role: 'AUDITOR', reason: error.reason ?? 'UNKNOWN' },
      });
      throw error;
    }
  }
  user.lastLoginAt = new Date();
  await user.save();
  return { user, token: signToken(user) };
};

export const previewAuditorInvite = (token) => getInvitePreview(token);

export const acceptAuditorInvite = async ({ token, password }) => {
  const user = await activateAuditorInvite({ token, password });
  return { user, token: signToken(user) };
};

export const getCurrentUser = (userId) => User.findById(userId);

export const updateProfile = async (userId, updates) => {
  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

export const revokeAllSessions = (userId) => User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });