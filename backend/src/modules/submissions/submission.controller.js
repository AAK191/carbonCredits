import * as submissionService from './submission.service.js';
import * as evidenceService from '../evidence/evidence.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const workspace = asyncHandler(async (req, res) => {
  const data = await submissionService.getWorkspace(req.company, req.params.assignmentId);
  sendSuccess(res, 200, 'Workspace retrieved', data);
});

export const saveDraft = asyncHandler(async (req, res) => {
  const data = await submissionService.saveDraft(
    req.company,
    req.params.assignmentId,
    req.body.measurements
  );
  sendSuccess(res, 200, 'Draft saved', data);
});

export const submit = asyncHandler(async (req, res) => {
  const submission = await submissionService.submitForReview(
    req.company,
    req.user,
    req.params.assignmentId
  );
  sendSuccess(res, 200, 'Submitted for review', { submission });
});

export const uploadEvidence = asyncHandler(async (req, res) => {
  const evidence = await evidenceService.uploadEvidence({
    company: req.company,
    user: req.user,
    assignmentId: req.params.assignmentId,
    documentType: req.body.documentType,
    file: req.file,
  });
  sendSuccess(res, 201, 'Evidence uploaded', { evidence });
});