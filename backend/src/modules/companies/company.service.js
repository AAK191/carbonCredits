import { Company } from '../../models/Company.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { ApiError } from '../../utils/ApiError.js';
import { appendAuditEvent } from '../audit/audit.service.js';

export const findCompanyByOwner = (userId) => Company.findOne({ owner: userId });

export const upsertCompanyProfile = async (user, data) => {
  const existing = await Company.findOne({ owner: user._id });

  const registrationNumber = data.registrationNumber.toUpperCase();
  const duplicate = await Company.exists({
    registrationNumber,
    owner: { $ne: user._id },
  });
  if (duplicate) {
    throw new ApiError(409, 'This company registration number is already registered');
  }

  if (existing && existing.sector !== data.sector) {
    const hasAssignments = await ChallengeAssignment.exists({ company: existing._id });
    if (hasAssignments) {
      throw new ApiError(400, 'Sector cannot be changed after challenges have been started');
    }
  }

  const company = await Company.findOneAndUpdate(
    { owner: user._id },
    { ...data, owner: user._id },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  if (!existing) {
    await appendAuditEvent({
      entityType: 'USER',
      entityId: user._id,
      action: 'COMPANY_PROFILE_CREATED',
      actorId: user._id,
      details: { companyId: String(company._id), sector: company.sector },
    });
  }

  return company;
};