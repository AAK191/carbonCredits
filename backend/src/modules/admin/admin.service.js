import { AuditReview } from '../../models/AuditReview.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';
import { BuyerProfile } from '../../models/BuyerProfile.js';
import { Challenge } from '../../models/Challenge.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { Company } from '../../models/Company.js';
import { CreditAllocation } from '../../models/CreditAllocation.js';
import { EligibilityAssessment } from '../../models/EligibilityAssessment.js';
import { MarketplaceListing } from '../../models/MarketplaceListing.js';
import { Submission } from '../../models/Submission.js';
import { Transaction } from '../../models/Transaction.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { fromUnits } from '../../utils/credits.js';
import { buildPagination } from '../../utils/pagination.js';
import { escapeRegex } from '../../utils/strings.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { notify } from '../notifications/notification.service.js';

const skipOf = ({ page, limit }) => (page - 1) * limit;
const searchPattern = (value) => new RegExp(escapeRegex(value), 'i');
const MANAGEABLE_ROLES = ['COMPANY', 'BUYER', 'AUDITOR'];

const decidedSubmissionIds = () =>
  AuditReview.find({ decision: { $ne: null } }).distinct('submission');

export const getDashboard = async () => {
  const [
    companies,
    buyers,
    auditorsPending,
    auditorsApproved,
    challengesActive,
    challengesTotal,
    awaitingReview,
    inReview,
    clearedCount,
    assessedCount,
    allocations,
    activeListings,
    txAgg,
    assignmentRows,
  ] = await Promise.all([
    Company.countDocuments(),
    User.countDocuments({ role: 'BUYER' }),
    User.countDocuments({ role: 'AUDITOR', approvalStatus: 'PENDING' }),
    User.countDocuments({ role: 'AUDITOR', approvalStatus: 'APPROVED' }),
    Challenge.countDocuments({ isActive: true }),
    Challenge.countDocuments(),
    Submission.countDocuments({ status: 'SUBMITTED', auditor: null }),
    AuditReview.countDocuments({ decision: null }),
    ChallengeAssignment.countDocuments({ status: 'CLEARED' }),
    EligibilityAssessment.countDocuments(),
    CreditAllocation.countDocuments(),
    MarketplaceListing.countDocuments({ status: 'ACTIVE' }),
    Transaction.aggregate([
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          units: { $sum: '$quantityUnits' },
          amount: { $sum: '$totalAmount' },
        },
      },
    ]),
    ChallengeAssignment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const tx = txAgg[0] ?? { count: 0, units: 0, amount: 0 };

  return {
    companies,
    buyers,
    auditorsPending,
    auditorsApproved,
    challenges: { active: challengesActive, total: challengesTotal },
    pipeline: {
      awaitingReview,
      inReview,
      eligibilityPending: Math.max(0, clearedCount - assessedCount),
    },
    credits: { allocations, activeListings },
    transactions: {
      count: tx.count,
      simulatedQuantity: fromUnits(tx.units),
      simulatedValue: Math.round(tx.amount * 100) / 100,
    },
    assignmentStatus: Object.fromEntries(assignmentRows.map((r) => [r._id, r.count])),
  };
};

export const listCompanies = async ({ search, page, limit }) => {
  const filter = {};
  if (search) {
    const pattern = searchPattern(search);
    filter.$or = [{ companyName: pattern }, { registrationNumber: pattern }, { state: pattern }];
  }

  const [companies, total] = await Promise.all([
    Company.find(filter)
      .sort({ createdAt: -1 })
      .skip(skipOf({ page, limit }))
      .limit(limit)
      .populate('owner', 'email isActive lastLoginAt')
      .lean(),
    Company.countDocuments(filter),
  ]);

  return { companies, pagination: buildPagination({ page, limit, total }) };
};

export const listUsers = async ({ role, approvalStatus, search, page, limit }) => {
  const filter = { role };
  if (approvalStatus) filter.approvalStatus = approvalStatus;
  if (search) {
    const pattern = searchPattern(search);
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [rows, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const ids = rows.map((u) => u._id);
  const ProfileModel = role === 'AUDITOR' ? AuditorProfile : BuyerProfile;
  const profiles = await ProfileModel.find({ user: { $in: ids } })
    .select('user organization location')
    .lean();
  const profileByUser = new Map(profiles.map((p) => [String(p.user), p]));

  return {
    users: rows.map((u) => ({ ...u, profile: profileByUser.get(String(u._id)) ?? null })),
    pagination: buildPagination({ page, limit, total }),
  };
};

// Deactivation takes effect on the next request, because authenticate reloads the user.
export const setUserActive = async (admin, userId, isActive) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'Account not found');
  if (!MANAGEABLE_ROLES.includes(user.role)) {
    throw new ApiError(400, 'Administrator accounts cannot be deactivated from this screen');
  }

  user.isActive = isActive;
  await user.save();

  const isAuditor = user.role === 'AUDITOR';
  const action = isAuditor
    ? (isActive ? 'AUDITOR_REINSTATED' : 'AUDITOR_REVOKED')
    : (isActive ? 'USER_REACTIVATED' : 'USER_DEACTIVATED');

  await appendAuditEvent({
    entityType: 'USER',
    entityId: user._id,
    action,
    actorId: admin._id,
    details: { role: user.role },
  });

  return user.toJSON();
};

export const setApproval = async (admin, userId, approvalStatus) => {
  const user = await User.findOneAndUpdate(
    { _id: userId, role: 'AUDITOR' },
    { approvalStatus },
    { new: true }
  );
  if (!user) throw new ApiError(404, 'Auditor not found');

  await appendAuditEvent({
    entityType: 'USER',
    entityId: user._id,
    action: approvalStatus === 'APPROVED' ? 'AUDITOR_APPROVED' : 'AUDITOR_REJECTED',
    actorId: admin._id,
  });

  const approved = approvalStatus === 'APPROVED';
  await notify({
    recipient: user._id,
    type: 'AUDITOR_APPROVAL',
    title: approved ? 'Application approved' : 'Application not approved',
    message: approved
      ? 'You can now receive review assignments.'
      : 'Your auditor application was not approved. Contact the platform administrator for details.',
    link: '/auditor',
  });

  return user.toJSON();
};

export const listAssignments = async ({ status, page, limit }) => {
  const filter = {};
  if (status) filter.status = status;

  const [assignments, total] = await Promise.all([
    ChallengeAssignment.find(filter)
      .sort({ startedAt: -1 })
      .skip(skipOf({ page, limit }))
      .limit(limit)
      .populate('company', 'companyName sector')
      .populate('challenge', 'code title')
      .lean(),
    ChallengeAssignment.countDocuments(filter),
  ]);

  return { assignments, pagination: buildPagination({ page, limit, total }) };
};

export const listSubmissions = async ({ state, page, limit }) => {
  let filter = {};
  if (state === 'awaiting') {
    filter = { status: 'SUBMITTED', auditor: null };
  } else if (state === 'in_review') {
    filter = {
      status: 'SUBMITTED',
      auditor: { $ne: null },
      _id: { $nin: await decidedSubmissionIds() },
    };
  } else if (state === 'decided') {
    filter = { _id: { $in: await decidedSubmissionIds() } };
  }

  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .sort({ submittedAt: -1 })
      .skip(skipOf({ page, limit }))
      .limit(limit)
      .populate('company', 'companyName sector')
      .populate({
        path: 'assignment',
        select: 'status targetStandard',
        populate: { path: 'challenge', select: 'code title' },
      })
      .populate('auditor', 'name email')
      .lean(),
    Submission.countDocuments(filter),
  ]);

  const auditorIds = submissions.map((s) => s.auditor?._id).filter(Boolean);
  const profiles = await AuditorProfile.find({ user: { $in: auditorIds } })
    .select('user organization')
    .lean();
  const orgByUser = new Map(profiles.map((p) => [String(p.user), p.organization]));
  for (const s of submissions) {
    if (s.auditor) s.auditor.organization = orgByUser.get(String(s.auditor._id)) ?? '';
  }

  return { submissions, pagination: buildPagination({ page, limit, total }) };
};

export const listTransactions = async ({ page, limit }) => {
  const [rows, total] = await Promise.all([
    Transaction.find().sort({ createdAt: -1 }).skip(skipOf({ page, limit })).limit(limit).lean(),
    Transaction.countDocuments(),
  ]);

  return {
    transactions: rows.map((t) => ({
      _id: t._id,
      receiptNumber: t.receiptNumber,
      quantity: fromUnits(t.quantityUnits),
      pricePerUnit: t.pricePerUnit,
      totalAmount: t.totalAmount,
      listingSnapshot: t.listingSnapshot,
      buyerSnapshot: t.buyerSnapshot,
      createdAt: t.createdAt,
    })),
    pagination: buildPagination({ page, limit, total }),
  };
};