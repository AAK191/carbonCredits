import { AuditorProfile } from '../../models/AuditorProfile.js';
import { AuditReview } from '../../models/AuditReview.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { Company } from '../../models/Company.js';
import { Submission } from '../../models/Submission.js';
import { ApiError } from '../../utils/ApiError.js';
import { MVP_STANDARDS, STANDARD_NAMES } from '../../config/constants.js';

const normalize = (name = '') =>
  name
    .toLowerCase()
    .replace(/\b(private|pvt|limited|ltd|llp)\b/g, '')
    .replace(/[^a-z0-9]/g, '');

// Open work per auditor: submitted, assigned, and not yet decided.
const openWorkloadMap = async (userIds) => {
  const decided = await AuditReview.distinct('submission', { decision: { $ne: null } });
  const rows = await Submission.aggregate([
    { $match: { auditor: { $in: userIds }, status: 'SUBMITTED', _id: { $nin: decided } } },
    { $group: { _id: '$auditor', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
};

// Loads the submission and checks whether it can be assigned at all.
export const loadAssignmentContext = async (submissionId) => {
  const submission = await Submission.findById(submissionId).lean();
  if (!submission) throw new ApiError(404, 'Submission not found');

  const assignment = await ChallengeAssignment.findById(submission.assignment).lean();
  const company = await Company.findById(submission.company).lean();
  if (!assignment || !company) throw new ApiError(404, 'Assignment or company not found');

  let blockedReason = null;
  if (submission.status !== 'SUBMITTED') {
    blockedReason = 'Only submitted work can be assigned to a VVB auditor.';
  } else if (submission.auditor) {
    blockedReason = 'This submission already has an assigned auditor.';
  } else if (!MVP_STANDARDS.includes(assignment.targetStandard)) {
    blockedReason = 'The company has not chosen a supported target standard (Verra VCS or Gold Standard).';
  } else if (await AuditReview.exists({ submission: submission._id, decision: { $ne: null } })) {
    blockedReason = 'A verification decision has already been recorded for this submission.';
  }

  return { submission, assignment, company, blockedReason };
};

// Checks every verified auditor against every rule. Returns the eligible list
// (sorted by fewest open reviews) and the excluded list with a reason for each.
export const evaluateAuditors = async ({ assignment, company }) => {
  const standard = assignment.targetStandard;
  const companyKey = normalize(company.companyName);

  const profiles = await AuditorProfile.find({ isVerified: true })
    .populate('auditorOrganization')
    .populate('user', 'name role approvalStatus isActive')
    .lean();

  const candidates = profiles.filter((p) => p.user?.role === 'AUDITOR');
  const workload = await openWorkloadMap(candidates.map((p) => p.user._id));

  const eligible = [];
  const excluded = [];

  for (const p of candidates) {
    const org = p.auditorOrganization;
    const userId = String(p.user._id);
    const row = {
      userId,
      name: p.user.name,
      organization: org?.name ?? p.organization ?? '',
      accreditationId: p.accreditationId ?? '',
    };

    let reason = null;
    if (p.user.approvalStatus !== 'APPROVED' || !p.user.isActive) {
      reason = 'Auditor account is suspended';
    } else if (!org) {
      reason = 'Not linked to a contracted VVB';
    } else if (!org.isActive) {
      reason = `${org.name} access is suspended`;
    } else if (new Date(org.contractExpiresAt) <= new Date()) {
      reason = `${org.name} contract has expired`;
    } else if (!org.accreditedStandards?.includes(standard)) {
      reason = `${org.name} is not accredited for ${STANDARD_NAMES[standard]}`;
    } else if (normalize(org.name) === companyKey || userId === String(company.owner)) {
      reason = 'Conflict of interest: same organization as this company';
    }

    if (reason) {
      excluded.push({ ...row, reason });
    } else {
      eligible.push({ ...row, openReviews: workload.get(userId) ?? 0 });
    }
  }

  eligible.sort((a, b) => a.openReviews - b.openReviews || a.name.localeCompare(b.name));
  return { eligible, excluded };
};

// The report the admin dialog shows before any assignment is made.
export const getEligibilityReport = async (submissionId) => {
  const { assignment, company, blockedReason } = await loadAssignmentContext(submissionId);
  if (blockedReason) {
    return { standard: assignment.targetStandard, blockedReason, eligible: [], excluded: [] };
  }
  const { eligible, excluded } = await evaluateAuditors({ assignment, company });
  return { standard: assignment.targetStandard, blockedReason: null, eligible, excluded };
};