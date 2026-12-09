import { Challenge } from '../../models/Challenge.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { EvidenceFile } from '../../models/EvidenceFile.js';
import { Submission } from '../../models/Submission.js';
import { ApiError } from '../../utils/ApiError.js';
import { runCalculation } from '../calculations/calculation.service.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';

// Assignments accept changes only while work is open.
const EDITABLE_ASSIGNMENT_STATUSES = ['IN_PROGRESS', 'CHANGES_REQUESTED'];

export const getCompanyAssignment = async (company, assignmentId) => {
  // Filtering by company returns 404 for other companies' assignments, so IDs cannot be probed.
  const assignment = await ChallengeAssignment.findOne({
    _id: assignmentId,
    company: company._id,
  }).lean();
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  const challenge = await Challenge.findById(assignment.challenge).lean();
  if (!challenge) throw new ApiError(404, 'Challenge not found');

  return { assignment, challenge };
};

export const getLatestSubmission = (assignmentId) =>
  Submission.findOne({ assignment: assignmentId }).sort({ cycle: -1 });

export const getOrCreateDraft = async (company, assignment) => {
  const existing = await getLatestSubmission(assignment._id);
  if (existing) return existing;

  try {
    const created = await Submission.create({
      assignment: assignment._id,
      company: company._id,
      cycle: 1,
    });

    await appendAuditEvent({
      entityType: 'SUBMISSION',
      entityId: created._id,
      action: 'SUBMISSION_CREATED',
      actorId: company.owner,
      details: { cycle: 1, assignmentId: String(assignment._id) },
    });

    return created;
  } catch (error) {
    // The unique index on (assignment, cycle) means a concurrent request already created it.
    if (error.code === 11000) return getLatestSubmission(assignment._id);
    throw error;
  }
};

export const assertEditable = (assignment, submission) => {
  if (!EDITABLE_ASSIGNMENT_STATUSES.includes(assignment.status)) {
    throw new ApiError(409, 'This challenge is no longer open for changes');
  }
  if (submission.status !== 'DRAFT') {
    throw new ApiError(409, 'This submission is locked while it is under review');
  }
};

const isDateUnit = (definition) => definition.unit === 'dates';

export const validateEntriesAgainstChallenge = (challenge, entries) => {
  const definitions = new Map(
    challenge.requiredMeasurements.map((d) => [`${d.key}|${d.phase}`, d])
  );
  const seen = new Set();

  for (const entry of entries) {
    const id = `${entry.key}|${entry.phase}`;
    const definition = definitions.get(id);

    // Rejecting unknown keys stops clients from storing arbitrary fields.
    if (!definition) {
      throw new ApiError(400, `"${entry.key}" (${entry.phase}) is not a measurement for this challenge`);
    }
    if (seen.has(id)) {
      throw new ApiError(400, `Duplicate entry for ${definition.label} (${entry.phase})`);
    }
    seen.add(id);

    if (isDateUnit(definition) && entry.value !== undefined) {
      throw new ApiError(400, `${definition.label} must be entered as dates`);
    }
    if (!isDateUnit(definition) && (entry.periodStart || entry.periodEnd)) {
      throw new ApiError(400, `${definition.label} must be entered as a number`);
    }
    if (entry.key === 'productionQuantity' && entry.value === 0) {
      throw new ApiError(400, 'Production quantity must be greater than zero');
    }
  }
};

export const findMissingMeasurements = (challenge, entries) => {
  const missing = [];
  for (const definition of challenge.requiredMeasurements) {
    const entry = entries.find((e) => e.key === definition.key && e.phase === definition.phase);
    const complete = isDateUnit(definition)
      ? Boolean(entry?.periodStart && entry?.periodEnd)
      : entry?.value !== undefined;
    if (!complete) {
      const phase = definition.phase === 'BASELINE' ? 'baseline' : 'current';
      missing.push(`${definition.label} (${phase})`);
    }
  }
  return missing;
};

export const getWorkspace = async (company, assignmentId) => {
  const { assignment, challenge } = await getCompanyAssignment(company, assignmentId);
  const submission = await getOrCreateDraft(company, assignment);
  const submissionData = submission.toObject();

  // Evidence is returned without its storage reference.
  const evidence = await EvidenceFile.find({ submission: submission._id })
    .select('-storage')
    .sort({ documentType: 1, version: -1 })
    .lean();

  const calculation =
    submission.status === 'SUBMITTED'
      ? submissionData.calculation
      : await runCalculation(challenge, submissionData.measurements);

  // The company sees the VVB organization only, not the individual auditor.
  const assigned = await Submission.findOne({
    assignment: assignment._id,
    auditor: { $ne: null },
  })
    .sort({ cycle: -1 })
    .select('auditor')
    .lean();
  const vvbProfile = assigned
    ? await AuditorProfile.findOne({ user: assigned.auditor }).select('organization').lean()
    : null;
  const assignedVvb = vvbProfile ? { organization: vvbProfile.organization } : null;

  return { assignment, challenge, submission: submissionData, evidence, calculation };
};

export const saveDraft = async (company, assignmentId, entries) => {
  const { assignment, challenge } = await getCompanyAssignment(company, assignmentId);
  const submission = await getOrCreateDraft(company, assignment);
  assertEditable(assignment, submission);

  validateEntriesAgainstChallenge(challenge, entries);

  // Saving replaces the full measurement set, so the client sends everything on each save.
  submission.measurements = entries;
  await submission.save();

  const submissionData = submission.toObject();
  const calculation = await runCalculation(challenge, submissionData.measurements);
  return { submission: submissionData, calculation };
};

export const submitForReview = async (company, user, assignmentId) => {
  const { assignment, challenge } = await getCompanyAssignment(company, assignmentId);
  const submission = await getLatestSubmission(assignment._id);
  if (!submission) throw new ApiError(400, 'Save your measurements before submitting');
  assertEditable(assignment, submission);

  const entries = submission.toObject().measurements;
  const activeDocs = new Set(
    (
      await EvidenceFile.find({ submission: submission._id, status: 'ACTIVE' })
        .select('documentType')
        .lean()
    ).map((doc) => doc.documentType)
  );

  const problems = [
    ...findMissingMeasurements(challenge, entries).map((label) => ({
      field: 'measurements',
      message: `Missing ${label}`,
    })),
    ...challenge.requiredDocuments
      .filter((doc) => !activeDocs.has(doc))
      .map((doc) => ({ field: 'evidence', message: `Missing evidence: ${doc}` })),
  ];

  if (problems.length > 0) {
    throw new ApiError(400, 'Submission is incomplete', problems);
  }

  const calculation = await runCalculation(challenge, entries);

  // The conditional update means two simultaneous submits cannot both succeed.
  const updated = await Submission.findOneAndUpdate(
    { _id: submission._id, status: 'DRAFT' },
    { status: 'SUBMITTED', submittedAt: new Date(), submittedBy: user._id, calculation },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This submission has already been submitted');

  await ChallengeAssignment.updateOne({ _id: assignment._id }, { status: 'SUBMITTED' });

  return updated.toObject();
};


