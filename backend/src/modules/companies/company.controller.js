import * as companyService from './company.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const getMine = asyncHandler(async (req, res) => {
  const company = await companyService.findCompanyByOwner(req.user._id);
  sendSuccess(res, 200, 'Company profile retrieved', { company });
});

export const upsertMine = asyncHandler(async (req, res) => {
  const company = await companyService.upsertCompanyProfile(req.user, req.body);
  sendSuccess(res, 200, 'Company profile saved', { company });
});