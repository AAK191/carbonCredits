export const SECTORS = [
  'SUGAR_MANUFACTURING',
  'FOUNDRY',
  'RICE_MILL',
  'GENERAL_MANUFACTURING',
  'AGRICULTURE',
  'BIOMASS_BIOCHAR',
];

export const COMPANY_SIZES = ['MICRO', 'SMALL', 'MEDIUM', 'LARGE'];
export const CHALLENGE_CATEGORIES = ['ENERGY_EFFICIENCY', 'RENEWABLE_ENERGY', 'AGRICULTURE'];
export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];

export const ASSIGNMENT_STATUSES = [
  'IN_PROGRESS',
  'SUBMITTED',
  'CHANGES_REQUESTED',
  'UNCLEAR',
  'CLEARED',
  'REJECTED',
  'WITHDRAWN',
];

export const SUBMISSION_STATUSES = ['DRAFT', 'SUBMITTED'];
export const EVIDENCE_STATUSES = ['ACTIVE', 'SUPERSEDED'];
export const EMISSION_FACTOR_KEYS = ['GRID_ELECTRICITY'];

export const REVIEW_DECISIONS = ['CLEARED', 'CHANGES_REQUESTED', 'UNCLEAR', 'REJECTED'];

export const REVIEW_CHECKLIST_KEYS = [
  'requiredDocumentsProvided',
  'documentsReadable',
  'baselineSupported',
  'currentSupported',
  'productionSupported',
  'calculationsChecked',
];

export const INTEGRITY_RESULTS = ['INTEGRITY_PASSED', 'INTEGRITY_MISMATCH', 'VERIFICATION_FAILED'];

export const ELIGIBILITY_STATUSES = ['ELIGIBLE', 'NOT_ELIGIBLE'];
export const ALLOCATION_STATUSES = ['DEMO_APPROVED', 'REVOKED'];

// Credit quantities are stored as integers in units of 1/10,000 tCO2e.
export const CREDIT_UNIT_SCALE = 10000;

export const LISTING_STATUSES = ['ACTIVE', 'PAUSED', 'SOLD_OUT', 'WITHDRAWN'];
export const ORGANIZATION_TYPES = ['CORPORATE', 'NGO', 'GOVERNMENT', 'OTHER'];
export const INVITE_STATUSES = ['PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED'];
export const TARGET_STANDARDS = ['UNDECIDED', 'VERRA_VCS', 'GOLD_STANDARD', 'CDM', 'OTHER'];

// Standards the MVP can assign and accredit. Other entries stay in TARGET_STANDARDS for reference only.
export const MVP_STANDARDS = ['VERRA_VCS', 'GOLD_STANDARD'];

export const STANDARD_NAMES = {
  VERRA_VCS: 'Verra VCS',
  GOLD_STANDARD: 'Gold Standard',
};