import * as assignmentService from './assignment.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const start = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.startAssignment(req.company, req.body.challengeId);
  sendSuccess(res, 201, 'Challenge started', { assignment });
});

export const list = asyncHandler(async (req, res) => {
  const data = await assignmentService.listAssignments(req.company, req.validatedQuery);
  sendSuccess(res, 200, 'Assignments retrieved', data);
});

export const summary = asyncHandler(async (req, res) => {
  const data = await assignmentService.getSummary(req.company);
  sendSuccess(res, 200, 'Summary retrieved', { summary: data });
});

export const getOne = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.getAssignment(req.company, req.params.id);
  sendSuccess(res, 200, 'Assignment retrieved', { assignment });
});

export const withdraw = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.withdrawAssignment(req.company, req.params.id);
  sendSuccess(res, 200, 'You have exited this challenge', { assignment });
});

export const setStandard = asyncHandler(async (req, res) => {
  const assignment = await assignmentService.setTargetStandard(
    req.company,
    req.params.id,
    req.body.standard
  );
  sendSuccess(res, 200, 'Target standard saved', { assignment });
});