import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { AuditorInvite } from '../../models/AuditorInvite.js';
import { AuditorOrganization } from '../../models/AuditorOrganization.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { sha256Hex } from '../../utils/crypto.js';
import { buildPagination } from '../../utils/pagination.js';
import { appendAuditEvent } from '../audit/audit.service.js';

export const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

// One message for every unusable link, so attackers learn nothing about which tokens exist.
const INVALID_LINK = 'This invitation link is invalid or has expired. Ask your administrator for a new one.';

const isContractActive = (organization) =>
  Boolean(organization?.isActive) && new Date(organization.contractExpiresAt) > new Date();

// Exact domain match. "veera.org.evil.com" and "mail.veera.org" do not match "@veera.org".
export const emailMatchesOrganization = (email, organization) => {
  const domain = email.split('@')[1]?.toLowerCase();
  return organization.allowedDomains.some((d) => d.replace(/^@/, '').toLowerCase() === domain);
};

const toInviteView = (invite, organizationName) => ({
  _id: invite._id,
  email: invite.email,
  name: invite.name,
  accreditationId: invite.accreditationId,
  organization: organizationName ?? null,
  status: invite.status,
  expiresAt: invite.expiresAt,
  createdAt: invite.createdAt,
});

export const createInvite = async (admin, { email, name, accreditationId, organizationId }) => {
  const organization = await AuditorOrganization.findById(organizationId);
  if (!organization) throw new ApiError(404, 'Contracted organization not found');
  if (!isContractActive(organization)) {
    throw new ApiError(400, `${organization.name} is suspended or its contract has expired`);
  }
  if (!emailMatchesOrganization(email, organization)) {
    throw new ApiError(
      400,
      `The email domain must be one of: ${organization.allowedDomains.join(', ')}`
    );
  }

  if (await User.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  if (await AuditorProfile.exists({ accreditationId })) {
    throw new ApiError(409, 'This accreditation ID is already registered');
  }

  // Only one live invitation per email. Earlier links stop working.
  await AuditorInvite.updateMany(
    { email, status: 'PENDING' },
    { status: 'REVOKED', revokedAt: new Date() }
  );

  // 32 random bytes, URL-safe. The raw token is returned once and never stored.
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  const invite = await AuditorInvite.create({
    email,
    name,
    accreditationId,
    organization: organization._id,
    tokenHash: sha256Hex(token),
    expiresAt,
    invitedBy: admin._id,
  });

  await appendAuditEvent({
    entityType: 'AUDITOR_INVITE',
    entityId: invite._id,
    action: 'INVITE_CREATED',
    actorId: admin._id,
    details: {
      email,
      accreditationId,
      organization: organization.name,
      expiresAt,
    },
  });

  return {
    invite: toInviteView(invite, organization.name),
    activationUrl: `${env.CLIENT_URL}/auditor/accept-invite?token=${token}`,
    expiresAt,
  };
};

export const activateAuditorInvite = async ({ token, password }) => {
  const invite = await AuditorInvite.findOne({ tokenHash: sha256Hex(token) }).populate('organization');
  if (!invite || invite.status !== 'PENDING') {
    throw new ApiError(400, INVALID_LINK);
  }

  if (invite.expiresAt <= new Date()) {
    await AuditorInvite.updateOne({ _id: invite._id, status: 'PENDING' }, { status: 'EXPIRED' });
    throw new ApiError(400, INVALID_LINK);
  }

  // Re-check the contract at activation. It may have changed since the invitation was issued.
  const organization = invite.organization;
  let denial = null;
  if (!isContractActive(organization)) {
    denial = ['ORGANIZATION_INACTIVE', 'The contracted organization is not active. Contact the platform administrator.'];
  } else if (!emailMatchesOrganization(invite.email, organization)) {
    denial = ['DOMAIN_MISMATCH', 'This email is no longer on the contracted domain. Contact the platform administrator.'];
  } else if (await User.exists({ email: invite.email })) {
    denial = ['EMAIL_IN_USE', 'An account with this email already exists.'];
  }

  if (denial) {
    await appendAuditEvent({
      entityType: 'AUDITOR_INVITE',
      entityId: invite._id,
      action: 'ACTIVATION_DENIED',
      actorId: null,
      details: { reason: denial[0], email: invite.email },
    });
    throw new ApiError(403, denial[1]);
  }

  // Claim the invitation atomically, so two tabs cannot both activate it.
  const claimed = await AuditorInvite.findOneAndUpdate(
    { _id: invite._id, status: 'PENDING' },
    { status: 'ACCEPTED', usedAt: new Date() },
    { new: true }
  );
  if (!claimed) throw new ApiError(400, INVALID_LINK);

  let user = null;
  try {
    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    user = await User.create({
      name: invite.name,
      email: invite.email,
      passwordHash,
      role: 'AUDITOR',
      approvalStatus: 'APPROVED',
      isActive: true,
    });

    await AuditorProfile.create({
      user: user._id,
      organization: organization.name,
      auditorOrganization: organization._id,
      accreditationId: invite.accreditationId,
      isVerified: true,
      verifiedAt: new Date(),
      verifiedBy: invite.invitedBy,
    });
  } catch (error) {
    // Undo the claim so the link can be retried, and remove any half-created account.
    if (user) await User.deleteOne({ _id: user._id });
    await AuditorInvite.updateOne({ _id: invite._id }, { status: 'PENDING', usedAt: null });
    throw error;
  }

  await appendAuditEvent({
    entityType: 'AUDITOR_INVITE',
    entityId: invite._id,
    action: 'INVITE_ACCEPTED',
    actorId: user._id,
    details: { organization: organization.name, accreditationId: invite.accreditationId },
  });
  await appendAuditEvent({
    entityType: 'USER',
    entityId: user._id,
    action: 'AUDITOR_ACTIVATED',
    actorId: user._id,
    details: { organization: organization.name },
  });

  return user;
};

export const revokeInvite = async (admin, id) => {
  const invite = await AuditorInvite.findOneAndUpdate(
    { _id: id, status: 'PENDING' },
    { status: 'REVOKED', revokedAt: new Date() },
    { new: true }
  ).populate('organization', 'name');
  if (!invite) throw new ApiError(404, 'Pending invitation not found');

  await appendAuditEvent({
    entityType: 'AUDITOR_INVITE',
    entityId: invite._id,
    action: 'INVITE_REVOKED',
    actorId: admin._id,
    details: { email: invite.email },
  });

  return toInviteView(invite, invite.organization?.name);
};

export const listInvites = async ({ status, page, limit }) => {
  const filter = { status };
  const [rows, total] = await Promise.all([
    AuditorInvite.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('organization', 'name')
      .lean(),
    AuditorInvite.countDocuments(filter),
  ]);

  return {
    invites: rows.map((i) => toInviteView(i, i.organization?.name)),
    pagination: buildPagination({ page, limit, total }),
  };
};

export const getInvitePreview = async (token) => {
  if (!token || token.length < 20) {
    return { state: 'INVALID', message: INVALID_LINK };
  }

  const invite = await AuditorInvite.findOne({ tokenHash: sha256Hex(token) })
    .populate('organization', 'name isActive contractExpiresAt')
    .lean();

  if (!invite) {
    return { state: 'INVALID', message: INVALID_LINK };
  }

  if (invite.status === 'ACCEPTED') {
    return {
      state: 'ALREADY_ACTIVATED',
      email: invite.email,
      message: 'This invitation has already been used to set the password and activate the account.',
    };
  }

  if (invite.status === 'REVOKED' || invite.status === 'EXPIRED') {
    return { state: 'INVALID', message: INVALID_LINK };
  }

  if (new Date(invite.expiresAt) <= new Date()) {
    await AuditorInvite.updateOne({ _id: invite._id, status: 'PENDING' }, { status: 'EXPIRED' });
    return { state: 'INVALID', message: INVALID_LINK };
  }

  if (!isContractActive(invite.organization)) {
    return {
      state: 'INACTIVE_ORG',
      message: 'The contracted organization is not active. Contact the platform administrator.',
    };
  }

  return {
    state: 'READY',
    name: invite.name,
    email: invite.email,
    accreditationId: invite.accreditationId,
    organization: invite.organization.name,
    expiresAt: invite.expiresAt,
  };
};