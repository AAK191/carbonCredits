import * as reviewService from './review.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const detail = asyncHandler(async (req, res) => {
  const data = await reviewService.getReviewDetail(req.user, req.params.submissionId);
  sendSuccess(res, 200, 'Review retrieved', data);
});

export const start = asyncHandler(async (req, res) => {
  const review = await reviewService.startReview(req.user, req.params.submissionId);
  sendSuccess(res, 200, 'Review started', { review });
});

export const verify = asyncHandler(async (req, res) => {
  const check = await reviewService.verifyEvidence(
    req.user,
    req.params.submissionId,
    req.params.evidenceId
  );
  sendSuccess(res, 200, 'Integrity check complete', { check });
});

export const decide = asyncHandler(async (req, res) => {
  const data = await reviewService.recordDecision(req.user, req.params.submissionId, req.body);
  sendSuccess(res, 200, 'Decision recorded', data);
});

export const assign = asyncHandler(async (req, res) => {
  const result = await service.assignAuditor(
    req.params.submissionId,
    req.body.auditorId,
    req.user._id
  );
  res.json(apiResponse('Auditor assigned', result));
});