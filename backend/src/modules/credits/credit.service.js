import { AuditReview } from '../../models/AuditReview.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { CreditAllocation } from '../../models/CreditAllocation.js';
import { EligibilityAssessment } from '../../models/EligibilityAssessment.js';
import { EvidenceFile } from '../../models/EvidenceFile.js';
import { Submission } from '../../models/Submission.js';
import { Challenge } from '../../models/Challenge.js';
import { Company } from '../../models/Company.js';
import { ApiError } from '../../utils/ApiError.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { notifyCompany } from '../notifications/notification.service.js';

// Recorded as a sentence so that auditors and companies can read the reason later.
const describeIntegrity = (review) => {
  const checks = review?.integritySnapshot ?? [];
  const failed = checks.filter((c) => c.result !== 'INTEGRITY_PASSED').length;
  return failed === 0
    ? `All ${checks.length} active document(s) passed integrity checks at clearance.`
    : `${failed} of ${checks.length} active document(s) did not pass integrity checks.`;
};

export const listEligibleQueue = async ({ status }) => {
  const clearedAssignments = await ChallengeAssignment.find({ status: 'CLEARED' })
    .select('company challenge closedAt')
    .populate('challenge', 'code title category')
    .populate('company', 'companyName sector state')
    .lean();

  const assessments = await EligibilityAssessment.find({
    assignment: { $in: clearedAssignments.map((a) => a._id) },
  }).lean();
  const byAssignment = new Map(assessments.map((a) => [String(a.assignment), a]));

  const items = clearedAssignments.map((a) => {
    const assessment = byAssignment.get(String(a._id)) ?? null;
    return {
      assignmentId: a._id,
      challenge: a.challenge,
      company: a.company,
      clearedAt: a.closedAt,
      assessment,
      assessmentStatus: assessment ? assessment.status : 'UNASSESSED',
    };
  });

  const filtered = items.filter((item) => {
    if (status === 'all') return true;
    if (status === 'unassessed') return item.assessmentStatus === 'UNASSESSED';
    if (status === 'eligible') return item.assessmentStatus === 'ELIGIBLE';
    return item.assessmentStatus === 'NOT_ELIGIBLE';
  });

  return { items: filtered };
};

export const recordAssessment = async (admin, { assignmentId, eligible, reason }) => {
  const assignment = await ChallengeAssignment.findById(assignmentId).lean();
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  // Only cleared work can be assessed. Rejected or changes-requested work returns 409.
  if (assignment.status !== 'CLEARED') {
    throw new ApiError(409, 'Only cleared challenges can be assessed for eligibility');
  }

  if (await EligibilityAssessment.exists({ assignment: assignment._id })) {
    throw new ApiError(409, 'This challenge already has an eligibility assessment');
  }

  // The cleared submission is the most recent one with a recorded decision.
  const review = await AuditReview.findOne({ assignment: assignment._id, decision: 'CLEARED' })
    .sort({ cycle: -1 })
    .lean();
  if (!review) throw new ApiError(409, 'No cleared review was found for this challenge');

  const submission = await Submission.findById(review.submission).lean();
  const evidenceCount = await EvidenceFile.countDocuments({ assignment: assignment._id, status: 'ACTIVE' });

  const calculation = submission?.calculation ?? null;
  const integrityPassed = (review.integritySnapshot ?? []).every((c) => c.result === 'INTEGRITY_PASSED');

  const assessment = await EligibilityAssessment.create({
    assignment: assignment._id,
    submission: review.submission,
    company: assignment.company,
    review: review._id,
    status: eligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE',
    reason: `${reason} ${describeIntegrity(review)}`,
    snapshot: {
      estimatedTco2e: calculation?.estimatedTco2e ?? null,
      reductionPercent: calculation?.reductionPercent ?? null,
      avoidedElectricityKwh: calculation?.avoidedElectricityKwh ?? null,
      emissionFactor: calculation?.emissionFactor ?? null,
      calculationStatus: calculation?.status ?? 'NOT_SUPPORTED',
      integrityPassed,
      evidenceCount,
    },
    assessedBy: admin._id,
  });

  await appendAuditEvent({
    entityType: 'ASSIGNMENT',
    entityId: assignment._id,
    action: 'ELIGIBILITY_ASSESSED',
    actorId: admin._id,
    details: { status: assessment.status, estimatedTco2e: assessment.snapshot.estimatedTco2e },
  });

  return assessment.toObject();
};

export const createAllocation = async (admin, { assessmentId, simulatedQuantity }) => {
  const assessment = await EligibilityAssessment.findById(assessmentId).lean();
  if (!assessment) throw new ApiError(404, 'Assessment not found');

  if (assessment.status !== 'ELIGIBLE') {
    throw new ApiError(409, 'Only eligible assessments can receive a simulated allocation');
  }

  const estimate = assessment.snapshot.estimatedTco2e;
  if (estimate === null || estimate === undefined) {
    throw new ApiError(
      409,
      'No tCO2e estimate was recorded for this challenge, so credits cannot be allocated. Record an emission factor first.'
    );
  }
  if (!assessment.snapshot.integrityPassed) {
    throw new ApiError(409, 'Allocation is blocked because integrity checks did not all pass');
  }
  if (simulatedQuantity > estimate) {
    throw new ApiError(
      400,
      `Simulated quantity cannot exceed the estimated ${estimate} tCO2e`
    );
  }

  // A unique index on "assessment" blocks duplicates, so concurrent requests cannot both succeed.
  let allocation;
  try {
    allocation = await CreditAllocation.create({
      assessment: assessment._id,
      assignment: assessment.assignment,
      company: assessment.company,
      estimatedTco2e: estimate,
      simulatedQuantity,
      allocatedBy: admin._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'This assessment has already produced an allocation');
    }
    throw error;
  }

  await appendAuditEvent({
    entityType: 'ASSIGNMENT',
    entityId: assessment.assignment,
    action: 'SIMULATED_CREDITS_ALLOCATED',
    actorId: admin._id,
    details: {
      allocationId: String(allocation._id),
      simulatedQuantity,
      estimatedTco2e: estimate,
      isOfficiallyIssued: false,
    },
  });
  
    await notifyCompany(assessment.company, {
    type: 'CREDITS_ALLOCATED',
    title: 'Simulated credits allocated',
    message: `${simulatedQuantity} tCO2e has been allocated to you as simulated credits. These are not officially issued.`,
    link: '/company/credits',
  });
  
  return allocation.toObject();
};

export const listCompanyAllocations = async (company) => {
  const allocations = await CreditAllocation.find({ company: company._id })
    .sort({ allocatedAt: -1 })
    .populate({
      path: 'assignment',
      select: 'challenge',
      populate: { path: 'challenge', select: 'code title category' },
    })
    .lean();

  const totals = allocations.reduce(
    (sum, a) => {
      if (a.status === 'DEMO_APPROVED') sum.simulated += a.simulatedQuantity;
      return sum;
    },
    { simulated: 0 }
  );

  return { allocations, totals: { simulatedQuantity: Number(totals.simulated.toFixed(4)) } };
};

export const listAllAllocations = () =>
  CreditAllocation.find()
    .sort({ allocatedAt: -1 })
    .populate('company', 'companyName sector')
    .lean();