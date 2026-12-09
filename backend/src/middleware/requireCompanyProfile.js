import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findCompanyByOwner } from '../modules/companies/company.service.js';

export const requireCompanyProfile = asyncHandler(async (req, res, next) => {
  const company = await findCompanyByOwner(req.user._id);
  if (!company) {
    throw new ApiError(403, 'Complete your company profile before starting challenges');
  }
  req.company = company;
  next();
});