import { AuditorProfile } from '../../models/AuditorProfile.js';
import { AuditReview } from '../../models/AuditReview.js';
import { Submission } from '../../models/Submission.js';
import { buildPagination } from '../../utils/pagination.js';

export const getProfile = (userId) => AuditorProfile.findOne({ user: userId }).lean();

export const upsertProfile = (user, data) =>
  AuditorProfile.findOneAndUpdate(
    { user: user._id },
    { ...data, user: user._id },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();

// Builds the auditor's queue. Each item is one submission assigned to this auditor.
const loadAssignedItems = async (userId) => {
  const submissions = await Submission.find({ auditor: userId })
    .sort({ assignedAt: -1 })
    .populate({
      path: 'assignment',
      select: 'status challenge',
      populate: { path: 'challenge', select: 'code title category' },
    })
    .populate('company', 'companyName sector state district')
    .lean();

  const reviews = await AuditReview.find({ submission: { $in: submissions.map((s) => s._id) } })
    .select('submission decision decidedAt')
    .lean();
  const reviewBySubmission = new Map(reviews.map((r) => [String(r.submission), r]));

  return submissions.map((s) => {
    const review = reviewBySubmission.get(String(s._id));
    return {
      submissionId: s._id,
      cycle: s.cycle,
      assignedAt: s.assignedAt,
      submittedAt: s.submittedAt,
      assignmentStatus: s.assignment?.status,
      challenge: s.assignment?.challenge,
      company: s.company,
      reviewStatus: review ? (review.decision ?? 'IN_REVIEW') : 'NOT_STARTED',
      decision: review?.decision ?? null,
      decidedAt: review?.decidedAt ?? null,
    };
  });
};

export const getDashboard = async (userId) => {
  const items = await loadAssignedItems(userId);
  const count = (predicate) => items.filter(predicate).length;

  return {
    assigned: items.length,
    pending: count((i) => !i.decision),
    completed: count((i) => Boolean(i.decision)),
    cleared: count((i) => i.decision === 'CLEARED'),
    changesRequested: count((i) => i.decision === 'CHANGES_REQUESTED'),
    rejected: count((i) => i.decision === 'REJECTED'),
  };
};

export const listAssignments = async (userId, { status, page, limit }) => {
  let items = await loadAssignedItems(userId);
  if (status === 'pending') items = items.filter((i) => !i.decision);
  if (status === 'completed') items = items.filter((i) => Boolean(i.decision));

  const total = items.length;
  return {
    assignments: items.slice((page - 1) * limit, page * limit),
    pagination: buildPagination({ page, limit, total }),
  };
};