import { Challenge } from '../../models/Challenge.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';
import { ASSIGNMENT_STATUSES } from '../../config/constants.js';
import { appendAuditEvent } from '../audit/audit.service.js';

const CHALLENGE_FIELDS = 'code title category difficulty expectedDurationDays';

const OPEN_STATUSES = ['IN_PROGRESS', 'CHANGES_REQUESTED', 'UNCLEAR'];

const findOpenAssignment = (companyId, challengeId) =>
  ChallengeAssignment.findOne({
    company: companyId,
    challenge: challengeId,
    isOpen: true,
  }).populate('challenge', CHALLENGE_FIELDS);

export const startAssignment = async (company, challengeId) => {
  const challenge = await Challenge.findById(challengeId);

  if (!challenge || !challenge.isActive) {
    throw new ApiError(404, 'Challenge not found or inactive');
  }
  if (!challenge.applicableSectors.includes(company.sector)) {
    throw new ApiError(400, "This challenge does not apply to your company's sector");
  }

  // Starting is idempotent: if open work already exists, return it.
  // A double-click or a retry after a network error opens the same workspace.
  const existing = await findOpenAssignment(company._id, challenge._id);
  if (existing) return existing;

  let assignment;
  try {
    assignment = await ChallengeAssignment.create({
      company: company._id,
      challenge: challenge._id,
    });
  } catch (error) {
    // A concurrent request created it first.
    if (error.code === 11000) return findOpenAssignment(company._id, challenge._id);
    throw error;
  }

  try {
    await appendAuditEvent({
      entityType: 'ASSIGNMENT',
      entityId: assignment._id,
      action: 'CHALLENGE_SELECTED',
      actorId: company.owner,
      details: { challengeCode: challenge.code, companyId: String(company._id) },
    });
  } catch (error) {
    // Roll back, so a failed audit write never leaves a started challenge without a record.
    await ChallengeAssignment.deleteOne({ _id: assignment._id });
    throw error;
  }

  return assignment.populate('challenge', CHALLENGE_FIELDS);
};

export const withdrawAssignment = async (company, assignmentId) => {
  const assignment = await ChallengeAssignment.findOne({
    _id: assignmentId,
    company: company._id,
  });
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  if (!OPEN_STATUSES.includes(assignment.status)) {
    throw new ApiError(409, 'Only open work can be exited. Submitted work is locked while it is under review.');
  }

  // Conditional update: a status change made in the meantime blocks the exit.
  const updated = await ChallengeAssignment.findOneAndUpdate(
    { _id: assignment._id, status: assignment.status, isOpen: true },
    { status: 'WITHDRAWN', isOpen: false, closedAt: new Date() },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This challenge changed. Refresh and try again.');

  await appendAuditEvent({
    entityType: 'ASSIGNMENT',
    entityId: updated._id,
    action: 'CHALLENGE_WITHDRAWN',
    actorId: company.owner,
    details: { previousStatus: assignment.status, companyId: String(company._id) },
  });

  return updated.toObject();
};


export const listAssignments = async (company, { status, page, limit }) => {
  const filter = { company: company._id };
  if (status) filter.status = status;

  const [assignments, total] = await Promise.all([
    ChallengeAssignment.find(filter)
      .sort({ startedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('challenge', CHALLENGE_FIELDS)
      .lean(),
    ChallengeAssignment.countDocuments(filter),
  ]);

  return {
    assignments,
    pagination: buildPagination({ page, limit, total }),
  };
};

export const getAssignment = async (company, id) => {
  // Filtering by company in the query means another company's ID returns 404,
  // not a 403 that would confirm the record exists.
  const assignment = await ChallengeAssignment.findOne({
    _id: id,
    company: company._id,
  })
    .populate('challenge', CHALLENGE_FIELDS)
    .lean();

  if (!assignment) throw new ApiError(404, 'Assignment not found');
  return assignment;
};

export const getSummary = async (company) => {
  const [statusRows, availableChallenges] = await Promise.all([
    ChallengeAssignment.aggregate([
      { $match: { company: company._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Challenge.countDocuments({ isActive: true, applicableSectors: company.sector }),
  ]);

  const counts = Object.fromEntries(ASSIGNMENT_STATUSES.map((status) => [status, 0]));
  for (const row of statusRows) counts[row._id] = row.count;

  return {
    availableChallenges,
    totalAssignments: Object.values(counts).reduce((sum, n) => sum + n, 0),
    inProgress: counts.IN_PROGRESS,
    submitted: counts.SUBMITTED,
    changesRequested: counts.CHANGES_REQUESTED,
    unclear: counts.UNCLEAR,
    cleared: counts.CLEARED,
    rejected: counts.REJECTED,
  };
};

export const setTargetStandard = async (company, assignmentId, standard) => {
  const assignment = await ChallengeAssignment.findOne({ _id: assignmentId, company: company._id });
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  if (!OPEN_STATUSES.includes(assignment.status)) {
    throw new ApiError(409, 'The target standard can only be changed while evidence is being collected');
  }

  const previous = assignment.targetStandard;
  assignment.targetStandard = standard;
  await assignment.save();

  await appendAuditEvent({
    entityType: 'ASSIGNMENT',
    entityId: assignment._id,
    action: 'TARGET_STANDARD_SET',
    actorId: company.owner,
    details: { from: previous, to: standard },
  });

  return assignment.toObject();
};