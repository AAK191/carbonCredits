import { AuditorProfile } from '../../models/AuditorProfile.js';
import { ApiError } from '../../utils/ApiError.js';

// Each denial carries a machine-readable reason, which is written to the audit log.
const deny = (reason, message) => {
  const error = new ApiError(403, message);
  error.reason = reason;
  throw error;
};

export const assertAuditorAccess = async (user) => {
  const profile = await AuditorProfile.findOne({ user: user._id })
    .populate('auditorOrganization')
    .lean();

  if (!profile || !profile.isVerified) {
    deny('NOT_VERIFIED', 'Your auditor account has not been verified. Contact the platform administrator.');
  }
  if (user.approvalStatus !== 'APPROVED' || !user.isActive) {
    deny('ACCOUNT_SUSPENDED', 'Your auditor account is suspended. Contact the platform administrator.');
  }

  const organization = profile.auditorOrganization;
  if (!organization) {
    deny('NO_ORGANIZATION', 'Your auditor account is not linked to a contracted organization.');
  }
  if (!organization.isActive) {
    deny('ORGANIZATION_SUSPENDED', `Access for ${organization.name} is suspended.`);
  }
  if (new Date(organization.contractExpiresAt) <= new Date()) {
    deny('CONTRACT_EXPIRED', `The contract with ${organization.name} has expired.`);
  }

  return { profile, organization };
};