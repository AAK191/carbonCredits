import { AuditReview } from '../../models/AuditReview.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { Company } from '../../models/Company.js';
import { EvidenceFile } from '../../models/EvidenceFile.js';
import { Submission } from '../../models/Submission.js';
import { User } from '../../models/User.js';
import { REVIEW_CHECKLIST_KEYS } from '../../config/constants.js';
import { ApiError } from '../../utils/ApiError.js';
import { sha256Hex } from '../../utils/crypto.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { fetchEvidenceFile } from '../evidence/evidence.service.js';
import { notify, notifyCompany } from '../notifications/notification.service.js';
import { evaluateAuditors, loadAssignmentContext } from './assignment.eligibility.js';

// Maps each decision to the assignment status and whether the challenge stays open.
const DECISION_EFFECTS = {
  CLEARED: { status: 'CLEARED', isOpen: false, event: 'CHALLENGE_CLEARED' },
  REJECTED: { status: 'REJECTED', isOpen: false, event: 'SUBMISSION_REJECTED' },
  CHANGES_REQUESTED: { status: 'CHANGES_REQUESTED', isOpen: true, event: 'CHANGES_REQUESTED' },
  UNCLEAR: { status: 'UNCLEAR', isOpen: true, event: 'REVIEW_UNCLEAR' },
};

// Every auditor action goes through this lookup. A submission the auditor is not assigned to returns 404.
const getAssignedSubmission = async (auditor, submissionId) => {
  const submission = await Submission.findOne({ _id: submissionId, auditor: auditor._id }).lean();
  if (!submission) throw new ApiError(404, 'Submission not found');
  return submission;
};

// mode: 'round_robin' picks the eligible auditor with the fewest open reviews.
// mode: 'manual' requires an auditorId from the eligible list and a written reason.
export const assignAuditor = async (admin, submissionId, { auditorId, mode = 'manual', reason = '' }) => {
  const { submission, assignment, company, blockedReason } = await loadAssignmentContext(submissionId);
  if (blockedReason) throw new ApiError(409, blockedReason);

  const { eligible, excluded } = await evaluateAuditors({ assignment, company });

  let chosen;
  if (mode === 'round_robin') {
    chosen = eligible[0];
    if (!chosen) {
      throw new ApiError(409, 'No eligible auditor is available for this standard right now.');
    }
  } else {
    if (!reason || reason.trim().length < 10) {
      throw new ApiError(400, 'Give a reason for choosing this auditor (at least 10 characters).');
    }

    chosen = eligible.find((e) => e.userId === String(auditorId));
    if (!chosen) {
      const blocked = excluded.find((e) => e.userId === String(auditorId));
      const message = blocked
        ? `Not eligible: ${blocked.reason}`
        : 'This auditor is not in the eligible list for this submission.';

      // Attempts to assign outside the rules are recorded, not silently dropped.
      await appendAuditEvent({
        entityType: 'SUBMISSION',
        entityId: submission._id,
        action: 'ASSIGNMENT_REJECTED',
        actorId: admin._id,
        details: { auditorId: String(auditorId), reason: message, standard: assignment.targetStandard },
      });
      throw new ApiError(400, message);
    }
  }

  // The conditional filter stops two admins from assigning the same submission at once.
  const updated = await Submission.findOneAndUpdate(
    { _id: submission._id, status: 'SUBMITTED', auditor: null },
    { auditor: chosen.userId, assignedAt: new Date(), assignedBy: admin._id },
    { new: true }
  ).lean();
  if (!updated) {
    throw new ApiError(409, 'This submission was assigned or changed. Refresh and try again.');
  }

  await appendAuditEvent({
    entityType: 'SUBMISSION',
    entityId: submission._id,
    action: 'AUDITOR_ASSIGNED',
    actorId: admin._id,
    details: {
      cycle: submission.cycle,
      auditorId: chosen.userId,
      organization: chosen.organization,
      standard: assignment.targetStandard,
      mode,
      openReviewsAtAssignment: chosen.openReviews,
      reason: mode === 'manual' ? reason.trim() : null,
    },
  });

  await notify({
    recipient: chosen.userId,
    type: 'AUDITOR_ASSIGNED',
    title: 'New review assigned',
    message: `A ${submission.cycle > 1 ? `cycle ${submission.cycle} ` : ''}submission has been assigned to you.`,
    link: `/auditor/reviews/${submission._id}`,
  });

  return {
    submission: updated,
    mode,
    assignedTo: { name: chosen.name, organization: chosen.organization },
  };
};

export const startReview = async (auditor, submissionId) => {
  const submission = await getAssignedSubmission(auditor, submissionId);

  // Starting is idempotent, so reloading the page does not create a second review.
  const existing = await AuditReview.findOne({ submission: submission._id }).lean();
  if (existing) return existing;

  if (submission.status !== 'SUBMITTED') {
    throw new ApiError(409, 'This submission is not ready for review');
  }

  let review;
  try {
    review = await AuditReview.create({
      submission: submission._id,
      assignment: submission.assignment,
      company: submission.company,
      cycle: submission.cycle,
      auditor: auditor._id,
      startedAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) return AuditReview.findOne({ submission: submission._id }).lean();
    throw error;
  }

  await appendAuditEvent({
    entityType: 'SUBMISSION',
    entityId: submission._id,
    action: 'REVIEW_STARTED',
    actorId: auditor._id,
    details: { cycle: submission.cycle },
  });

  return review.toObject();
};

// Re-downloads the file and recomputes its hash. Failures are reported, never treated as a pass.
const checkEvidenceIntegrity = async (evidence) => {
  const base = {
    evidenceId: String(evidence._id),
    documentType: evidence.documentType,
    version: evidence.version,
    storedHash: evidence.sha256,
    checkedAt: new Date().toISOString(),
  };

  try {
    const buffer = await fetchEvidenceFile(evidence);
    const computedHash = sha256Hex(buffer);
    return {
      ...base,
      computedHash,
      result: computedHash === evidence.sha256 ? 'INTEGRITY_PASSED' : 'INTEGRITY_MISMATCH',
    };
  } catch {
    return { ...base, computedHash: null, result: 'VERIFICATION_FAILED' };
  }
};

export const verifyEvidence = async (auditor, submissionId, evidenceId) => {
  const submission = await getAssignedSubmission(auditor, submissionId);
  const evidence = await EvidenceFile.findOne({ _id: evidenceId, assignment: submission.assignment });
  if (!evidence) throw new ApiError(404, 'Evidence not found');

  const check = await checkEvidenceIntegrity(evidence);

  await appendAuditEvent({
    entityType: 'EVIDENCE',
    entityId: evidence._id,
    action: 'HASH_VERIFIED',
    actorId: auditor._id,
    details: {
      submissionId: String(submission._id),
      documentType: evidence.documentType,
      version: evidence.version,
      storedHash: check.storedHash,
      computedHash: check.computedHash,
      result: check.result,
    },
  });

  return check;
};

export const getReviewDetail = async (auditor, submissionId) => {
  const submission = await getAssignedSubmission(auditor, submissionId);

  const [assignment, company, review, evidence, history] = await Promise.all([
    ChallengeAssignment.findById(submission.assignment)
      .select('status challenge')
      .populate('challenge')
      .lean(),
    Company.findById(submission.company)
      .select('companyName sector companySize registrationNumber state district')
      .lean(),
    AuditReview.findOne({ submission: submission._id }).lean(),
    EvidenceFile.find({ assignment: submission.assignment })
      .select('-storage')
      .sort({ documentType: 1, version: -1 })
      .lean(),
    AuditReview.find({ assignment: submission.assignment })
      .sort({ cycle: 1 })
      .select('cycle decision comment decidedAt')
      .lean(),
  ]);

  return {
    submission: {
      _id: submission._id,
      cycle: submission.cycle,
      status: submission.status,
      measurements: submission.measurements,
      calculation: submission.calculation,
      submittedAt: submission.submittedAt,
    },
    assignment: { _id: assignment._id, status: assignment.status },
    challenge: assignment.challenge,
    company,
    review,
    evidence,
    history,
  };
};

export const recordDecision = async (auditor, submissionId, { decision, comment, checklist }) => {
  const submission = await getAssignedSubmission(auditor, submissionId);

  const review = await AuditReview.findOne({ submission: submission._id }).lean();
  if (!review) throw new ApiError(409, 'Start the review before recording a decision');
  if (review.decision) throw new ApiError(409, 'A decision has already been recorded for this submission');

  // CLEARED requires every manual checklist item. Integrity is checked below, not taken from the client.
  if (decision === 'CLEARED') {
    const unconfirmed = REVIEW_CHECKLIST_KEYS.filter((key) => !checklist[key]);
    if (unconfirmed.length > 0) {
      throw new ApiError(
        400,
        'Every checklist item must be confirmed before clearing',
        unconfirmed.map((key) => ({ field: 'checklist', message: `${key} must be confirmed` }))
      );
    }
  }

  const activeEvidence = await EvidenceFile.find({ assignment: submission.assignment, status: 'ACTIVE' });
  const integritySnapshot = await Promise.all(activeEvidence.map(checkEvidenceIntegrity));
  const failedChecks = integritySnapshot.filter((check) => check.result !== 'INTEGRITY_PASSED');

  if (decision === 'CLEARED' && failedChecks.length > 0) {
    throw new ApiError(
      409,
      'Clearing is blocked until every document passes its integrity check',
      failedChecks.map((check) => ({ field: check.documentType, message: check.result }))
    );
  }

  const decidedAt = new Date();

  // The conditional filter means only one decision can ever be stored for this review.
  const updatedReview = await AuditReview.findOneAndUpdate(
    { _id: review._id, decision: null },
    { decision, comment, checklist, integritySnapshot, decidedAt },
    { new: true }
  ).lean();
  if (!updatedReview) throw new ApiError(409, 'A decision has already been recorded for this submission');

  const effect = DECISION_EFFECTS[decision];
  await ChallengeAssignment.updateOne(
    { _id: submission.assignment },
    { status: effect.status, isOpen: effect.isOpen, closedAt: effect.isOpen ? null : decidedAt }
  );

  // Changes requested and unclear both open a new cycle. Earlier cycles stay locked.
  if (decision === 'CHANGES_REQUESTED' || decision === 'UNCLEAR') {
    await Submission.create({
      assignment: submission.assignment,
      company: submission.company,
      cycle: submission.cycle + 1,
      status: 'DRAFT',
      measurements: submission.measurements,
    });
  }

  await notifyCompany(submission.company, {
    type: 'REVIEW_DECIDED',
    title: `Auditor decision: ${decision.replace(/_/g, ' ').toLowerCase()}`,
    message: comment,
    link: `/company/my-challenges/${submission.assignment}`,
  });

  await appendAuditEvent({
    entityType: 'SUBMISSION',
    entityId: submission._id,
    action: 'REVIEW_COMPLETED',
    actorId: auditor._id,
    details: {
      cycle: submission.cycle,
      decision,
      integrityChecks: integritySnapshot.length,
      failedIntegrityChecks: failedChecks.length,
    },
  });

  await appendAuditEvent({
    entityType: 'SUBMISSION',
    entityId: submission._id,
    action: effect.event,
    actorId: auditor._id,
    details: { cycle: submission.cycle, comment },
  });

  return { review: updatedReview, assignmentStatus: effect.status };
};