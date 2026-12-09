import * as creditService from './credit.service.js';
import { Company } from '../../models/Company.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendSuccess } from '../../utils/response.js';

export const eligibleQueue = asyncHandler(async (req, res) => {
  const data = await creditService.listEligibleQueue(req.validatedQuery);
  sendSuccess(res, 200, 'Eligibility queue retrieved', data);
});

export const assess = asyncHandler(async (req, res) => {
  const assessment = await creditService.recordAssessment(req.user, req.body);
  sendSuccess(res, 201, 'Eligibility assessment recorded', { assessment });
});

export const allocate = asyncHandler(async (req, res) => {
  const allocation = await creditService.createAllocation(req.user, req.body);
  sendSuccess(res, 201, 'Simulated allocation created', { allocation });
});

export const myAllocations = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ owner: req.user._id }).lean();
  if (!company) throw new ApiError(403, 'Complete your company profile first');
  const data = await creditService.listCompanyAllocations(company);
  sendSuccess(res, 200, 'Simulated credits retrieved', data);
});

export const allAllocations = asyncHandler(async (req, res) => {
  const allocations = await creditService.listAllAllocations();
  sendSuccess(res, 200, 'Allocations retrieved', { allocations });
});