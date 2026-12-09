import { CreditAllocation } from '../../models/CreditAllocation.js';
import { EligibilityAssessment } from '../../models/EligibilityAssessment.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { Company } from '../../models/Company.js';
import { MarketplaceListing } from '../../models/MarketplaceListing.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';
import { escapeRegex } from '../../utils/strings.js';
import { fromUnits, toUnits } from '../../utils/credits.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { notifyCompany } from '../notifications/notification.service.js';
import { AuditReview } from '../../models/AuditReview.js';
import { AuditorProfile } from '../../models/AuditorProfile.js';

// Statuses visible to visitors. Withdrawn listings are hidden from everyone.
export const PUBLIC_STATUSES = ['ACTIVE', 'PAUSED', 'SOLD_OUT'];

const SORTS = {
  newest: { listedAt: -1, _id: -1 },
  price_asc: { indicativePricePerUnit: 1, _id: 1 },
  price_desc: { indicativePricePerUnit: -1, _id: -1 },
  quantity_desc: { availableUnits: -1, _id: -1 },
};

// Explicit allow-list. Anything not named here never leaves the server.
export const toPublicListing = (l) => ({
  _id: l._id,
  projectName: l.projectName,
  companyName: l.companyName,
  sector: l.sector,
  state: l.state,
  district: l.district,
  challenge: {
    code: l.challenge.code,
    title: l.challenge.title,
    category: l.challenge.category,
    objective: l.challenge.objective,
  },
  estimatedTco2e: l.estimatedTco2e,
  totalQuantity: fromUnits(l.totalUnits),
  availableQuantity: fromUnits(l.availableUnits),
  pricePerUnit: l.indicativePricePerUnit,
  status: l.status,
  auditDecision: 'CLEARED',
  evidenceVerification: {
    integrityPassed: l.evidence.integrityPassed,
    documentCount: l.evidence.documentCount,
  },
  standard: l.standard ?? 'UNDECIDED',
  verifiedBy: l.verifiedBy ?? '',
  registrySerial: l.registrySerial ?? '',
  evidenceAuditTrail: Boolean(l.evidenceAuditTrail),
  listedAt: l.listedAt,
  isOfficiallyIssued: false,
  label: l.label,
});

const exactCaseInsensitive = (value) => new RegExp(`^${escapeRegex(value)}$`, 'i');

export const browseListings = async (query) => {
  const filter = { status: 'ACTIVE', availableUnits: { $gt: 0 } };

  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ projectName: pattern }, { companyName: pattern }];
  }
  if (query.sector) filter.sector = query.sector;
  if (query.state) filter.state = exactCaseInsensitive(query.state);
  if (query.category) filter['challenge.category'] = query.category;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.indicativePricePerUnit = {};
    if (query.minPrice !== undefined) filter.indicativePricePerUnit.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.indicativePricePerUnit.$lte = query.maxPrice;
  }
  if (query.minQuantity !== undefined) {
    filter.availableUnits = { $gt: 0, $gte: toUnits(query.minQuantity) };
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter).sort(SORTS[query.sort]).skip(skip).limit(query.limit).lean(),
    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    listings: items.map(toPublicListing),
    pagination: buildPagination({ page: query.page, limit: query.limit, total }),
  };
};

export const listStates = async () => {
  const states = await MarketplaceListing.distinct('state', {
    status: 'ACTIVE',
    availableUnits: { $gt: 0 },
  });
  return states.sort();
};

export const getPublicListing = async (id) => {
  const listing = await MarketplaceListing.findById(id).lean();
  if (!listing || !PUBLIC_STATUSES.includes(listing.status)) {
    throw new ApiError(404, 'Listing not found');
  }
  return toPublicListing(listing);
};

export const createListing = async (admin, { allocationId, projectName, indicativePricePerUnit }) => {
  const allocation = await CreditAllocation.findById(allocationId).lean();
  if (!allocation) throw new ApiError(404, 'Allocation not found');
  if (allocation.status !== 'DEMO_APPROVED') {
    throw new ApiError(409, 'Only approved demonstration allocations can be listed');
  }
  if (allocation.isOfficiallyIssued !== false) {
    throw new ApiError(409, 'Allocation is not a simulated allocation');
  }

  const assignment = await ChallengeAssignment.findById(allocation.assignment)
    .populate('challenge', 'code title category objective')
    .lean();
  if (!assignment || assignment.status !== 'CLEARED') {
    throw new ApiError(409, 'The underlying challenge is no longer cleared');
  }

  const assessment = await EligibilityAssessment.findById(allocation.assessment).lean();
  if (!assessment || assessment.status !== 'ELIGIBLE') {
    throw new ApiError(409, 'The underlying assessment is not eligible');
  }

  const company = await Company.findById(allocation.company).lean();
  if (!company) throw new ApiError(404, 'Company not found');

  const totalUnits = toUnits(allocation.simulatedQuantity);
  if (totalUnits < 1) throw new ApiError(400, 'The allocation is too small to list');

  const review = assessment.review
    ? await AuditReview.findById(assessment.review).lean()
    : null;
  const vvb = review
    ? await AuditorProfile.findOne({ user: review.auditor }).select('organization').lean()
    : null;

  let listing;
  try {
    listing = await MarketplaceListing.create({
      allocation: allocation._id,
      company: company._id,
      assignment: assignment._id,
      projectName,
      companyName: company.companyName,
      sector: company.sector,
      state: company.state,
      district: company.district,
      challenge: {
        code: assignment.challenge.code,
        title: assignment.challenge.title,
        category: assignment.challenge.category,
        objective: assignment.challenge.objective,
      },
      estimatedTco2e: allocation.estimatedTco2e,
      totalUnits,
      availableUnits: totalUnits,
      indicativePricePerUnit,
      evidence: {
        integrityPassed: assessment.snapshot.integrityPassed,
        documentCount: assessment.snapshot.evidenceCount,
      },
      standard: assignment.targetStandard ?? 'UNDECIDED',
      verifiedBy: vvb?.organization ?? '',
      registrySerial: '',
      evidenceAuditTrail: Boolean(assessment.snapshot.integrityPassed),
      listedBy: admin._id,
    });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'This allocation is already listed');
    throw error;
  }

  await appendAuditEvent({
    entityType: 'LISTING',
    entityId: listing._id,
    action: 'MARKETPLACE_LISTING_CREATED',
    actorId: admin._id,
    details: {
      allocationId: String(allocation._id),
      totalUnits,
      pricePerUnit: indicativePricePerUnit,
      isOfficiallyIssued: false,
    },
  });

  await notifyCompany(company._id, {
    type: 'LISTING_PUBLISHED',
    title: 'Simulated credits listed',
    message: `"${projectName}" is now listed in the demonstration marketplace.`,
    link: '/company/credits',
  });
  return listing.toObject();
};

export const updateListing = async (admin, id, data) => {
  const listing = await MarketplaceListing.findById(id).lean();
  if (!listing) throw new ApiError(404, 'Listing not found');
  if (listing.status === 'WITHDRAWN') {
    throw new ApiError(409, 'Withdrawn listings cannot be changed');
  }
  if (listing.status === 'SOLD_OUT' && data.status !== undefined && data.status !== 'WITHDRAWN') {
    throw new ApiError(409, 'Sold-out listings can only be withdrawn');
  }
  if (data.status === 'ACTIVE' && listing.availableUnits === 0) {
    throw new ApiError(409, 'A listing with no remaining quantity cannot be reactivated');
  }

  const update = {};
  let action = 'LISTING_PRICE_UPDATED';
  if (data.indicativePricePerUnit !== undefined) update.indicativePricePerUnit = data.indicativePricePerUnit;
  if (data.status !== undefined) {
    update.status = data.status;
    action = 'LISTING_STATUS_CHANGED';
  }

  // Filtering on the current status stops two admin edits from overwriting each other.
  const updated = await MarketplaceListing.findOneAndUpdate(
    { _id: listing._id, status: listing.status },
    update,
    { new: true, runValidators: true }
  ).lean();
  if (!updated) throw new ApiError(409, 'This listing changed. Refresh and try again.');

  await appendAuditEvent({
    entityType: 'LISTING',
    entityId: listing._id,
    action,
    actorId: admin._id,
    details: { from: listing.status, to: updated.status, pricePerUnit: updated.indicativePricePerUnit },
  });

  return updated;
};

export const listAllListings = () =>
  MarketplaceListing.find().sort({ listedAt: -1 }).lean();