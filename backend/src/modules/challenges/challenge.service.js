import { Challenge } from '../../models/Challenge.js';
import { ChallengeAssignment } from '../../models/ChallengeAssignment.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';
import { escapeRegex } from '../../utils/strings.js';
import { findCompanyByOwner } from '../companies/company.service.js';
import { appendAuditEvent } from '../audit/audit.service.js';

const isAdmin = (user) => user.role === 'ADMIN';

const resolveCompany = (user) =>
  user.role === 'COMPANY' ? findCompanyByOwner(user._id) : null;

// Adds isRecommended and the company's open assignment to each challenge,
// using one extra query for the whole page rather than one per challenge.
const decorate = async (challenges, company) => {
  let openByChallenge = new Map();

  if (company && challenges.length > 0) {
    const open = await ChallengeAssignment.find({
      company: company._id,
      isOpen: true,
      challenge: { $in: challenges.map((c) => c._id) },
    })
      .select('challenge status')
      .lean();

    openByChallenge = new Map(
      open.map((a) => [String(a.challenge), { id: a._id, status: a.status }])
    );
  }

  return challenges.map((challenge) => ({
    ...challenge,
    isRecommended: Boolean(company && challenge.applicableSectors.includes(company.sector)),
    myAssignment: company ? (openByChallenge.get(String(challenge._id)) ?? null) : null,
  }));
};

export const listChallenges = async (user, query) => {
  const company = await resolveCompany(user);

  const filter = {};

  if (!(isAdmin(user) && query.includeInactive === 'true')) {
    filter.isActive = true;
  }
  if (query.category) filter.category = query.category;
  if (query.difficulty) filter.difficulty = query.difficulty;

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: pattern }, { code: pattern }];
  }

  if (query.view === 'recommended') {
    if (!company) {
      throw new ApiError(400, 'Complete your company profile to see recommended challenges');
    }
    filter.applicableSectors = company.sector;
  } else if (query.sector) {
    filter.applicableSectors = query.sector;
  }

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    Challenge.find(filter).sort({ code: 1 }).skip(skip).limit(query.limit).lean(),
    Challenge.countDocuments(filter),
  ]);

  return {
    challenges: await decorate(items, company),
    pagination: buildPagination({ page: query.page, limit: query.limit, total }),
  };
};

export const getChallenge = async (user, id) => {
  const company = await resolveCompany(user);
  const challenge = await Challenge.findById(id).lean();

  if (!challenge || (!challenge.isActive && !isAdmin(user))) {
    throw new ApiError(404, 'Challenge not found');
  }

  const [decorated] = await decorate([challenge], company);
  return decorated;
};

export const createChallenge = async (user, data) => {
  const challenge = await Challenge.create({ ...data, createdBy: user._id });

  await appendAuditEvent({
    entityType: 'CHALLENGE',
    entityId: challenge._id,
    action: 'CHALLENGE_CREATED',
    actorId: user._id,
    details: { code: challenge.code, isActive: challenge.isActive },
  });

  return challenge.toObject();
};

export const updateChallenge = async (user, id, data) => {
  const challenge = await Challenge.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!challenge) throw new ApiError(404, 'Challenge not found');

  await appendAuditEvent({
    entityType: 'CHALLENGE',
    entityId: challenge._id,
    action: 'CHALLENGE_UPDATED',
    actorId: user._id,
    details: { code: challenge.code, fields: Object.keys(data), isActive: challenge.isActive },
  });

  return challenge.toObject();
};
