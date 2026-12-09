import * as auditorService from './auditor.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const getMe = asyncHandler(async (req, res) => {
  const profile = await auditorService.getProfile(req.user._id);
  sendSuccess(res, 200, 'Auditor profile retrieved', { profile });
});

export const saveMe = asyncHandler(async (req, res) => {
  const profile = await auditorService.upsertProfile(req.user, req.body);
  sendSuccess(res, 200, 'Auditor profile saved', { profile });
});

export const dashboard = asyncHandler(async (req, res) => {
  const data = await auditorService.getDashboard(req.user._id);
  sendSuccess(res, 200, 'Auditor dashboard retrieved', data);
});

export const assignments = asyncHandler(async (req, res) => {
  const data = await auditorService.listAssignments(req.user._id, req.validatedQuery);
  sendSuccess(res, 200, 'Auditor assignments retrieved', data);
});