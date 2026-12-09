import { AuditorOrganization } from '../../models/AuditorOrganization.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';
import { ApiError } from '../../utils/ApiError.js';
import { appendAuditEvent } from '../audit/audit.service.js';

const contractStatus = (org) => {
  if (!org.isActive) return 'SUSPENDED';
  if (new Date(org.contractExpiresAt) <= new Date()) return 'EXPIRED';
  return 'ACTIVE';
};

const normalizeDomains = (domains) =>
  [...new Set(domains.map((d) => (d.startsWith('@') ? d : `@${d}`).toLowerCase()))];

export const listOrganizations = async () => {
  const orgs = await AuditorOrganization.find().sort({ name: 1 }).lean();

  const counts = await AuditorProfile.aggregate([
    { $match: { auditorOrganization: { $in: orgs.map((o) => o._id) } } },
    { $group: { _id: '$auditorOrganization', count: { $sum: 1 } } },
  ]);
  const byOrg = new Map(counts.map((c) => [String(c._id), c.count]));

  return orgs.map((o) => ({
    ...o,
    accreditedAuditors: byOrg.get(String(o._id)) ?? 0,
    contractStatus: contractStatus(o),
  }));
};

export const createOrganization = async (admin, data) => {
  const org = await AuditorOrganization.create({
    ...data,
    allowedDomains: normalizeDomains(data.allowedDomains),
    createdBy: admin._id,
  });

  await appendAuditEvent({
    entityType: 'AUDITOR_ORGANIZATION',
    entityId: org._id,
    action: 'ORGANIZATION_CREATED',
    actorId: admin._id,
    details: {
      name: org.name,
      contractReferenceId: org.contractReferenceId,
      contractExpiresAt: org.contractExpiresAt,
    },
  });

  return { ...org.toObject(), accreditedAuditors: 0, contractStatus: contractStatus(org) };
};

export const updateOrganization = async (admin, id, data) => {
  // "reason" is recorded in the audit log, not stored on the organization.
  const { reason, ...changes } = data;
  if (changes.allowedDomains) changes.allowedDomains = normalizeDomains(changes.allowedDomains);

  const org = await AuditorOrganization.findByIdAndUpdate(id, changes, {
    new: true,
    runValidators: true,
  });
  if (!org) throw new ApiError(404, 'Contracted organization not found');

  let action = 'ORGANIZATION_UPDATED';
  if (changes.isActive === false) action = 'ORGANIZATION_SUSPENDED';
  if (changes.isActive === true) action = 'ORGANIZATION_REINSTATED';

  await appendAuditEvent({
    entityType: 'AUDITOR_ORGANIZATION',
    entityId: org._id,
    action,
    actorId: admin._id,
    details: {
      changedFields: Object.keys(changes),
      reason: reason ?? null,
      contractExpiresAt: org.contractExpiresAt,
    },
  });

  return { ...org.toObject(), contractStatus: contractStatus(org) };
};