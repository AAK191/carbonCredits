import type { Sector } from './company';
import type { AssignmentStatus, ChallengeCategory, Difficulty } from './challenge';

export interface DashboardSummary {
  companies: number;
  buyers: number;
  auditorsPending: number;
  auditorsApproved: number;
  challenges: { active: number; total: number };
  pipeline: { awaitingReview: number; inReview: number; eligibilityPending: number };
  credits: { allocations: number; activeListings: number };
  transactions: { count: number; simulatedQuantity: number; simulatedValue: number };
  assignmentStatus: Partial<Record<AssignmentStatus, number>>;
}

export interface AdminCompany {
  _id: string;
  companyName: string;
  registrationNumber: string;
  sector: Sector;
  state: string;
  district: string;
  createdAt: string;
  owner: { _id: string; email: string; isActive: boolean; lastLoginAt?: string };
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'BUYER' | 'AUDITOR';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  profile: { organization?: string; location?: string } | null;
}

export interface AdminAssignment {
  _id: string;
  status: AssignmentStatus;
  isOpen: boolean;
  startedAt: string;
  company: { companyName: string; sector: Sector };
  challenge: { code: string; title: string };
}

export interface AdminSubmission {
  _id: string;
  cycle: number;
  status: 'DRAFT' | 'SUBMITTED';
  submittedAt?: string;
  company: { companyName: string; sector: Sector };
  assignment: {
    status: AssignmentStatus;
    targetStandard?: string;
    challenge: { code: string; title: string };
  };
  auditor: { _id: string; name: string; email: string; organization?: string } | null;
}

export interface AdminTransaction {
  _id: string;
  receiptNumber: string;
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  listingSnapshot: { projectName: string; companyName: string; challengeCode: string };
  buyerSnapshot: { name: string; email: string };
  createdAt: string;
}

export interface ChallengeAdmin {
  _id: string;
  code: string;
  title: string;
  description: string;
  objective: string;
  category: ChallengeCategory;
  applicableSectors: Sector[];
  difficulty: Difficulty;
  expectedDurationDays: number;
  implementationSteps: string[];
  requiredMeasurements: { key: string; label: string; unit: string; phase: 'BASELINE' | 'CURRENT' }[];
  requiredDocuments: string[];
  evaluationCriteria: string[];
  isActive: boolean;
}

export interface EligibilityItem {
  assignmentId: string;
  challenge: { code: string; title: string; category: ChallengeCategory };
  company: { companyName: string; sector: Sector; state: string };
  clearedAt?: string;
  assessment: {
    _id: string;
    status: 'ELIGIBLE' | 'NOT_ELIGIBLE';
    snapshot: {
      estimatedTco2e: number | null;
      integrityPassed: boolean;
      evidenceCount: number;
    };
  } | null;
  assessmentStatus: 'UNASSESSED' | 'ELIGIBLE' | 'NOT_ELIGIBLE';
}

export interface AdminAllocation {
  _id: string;
  assessment: string;
  assignment: string;
  company: { companyName: string; sector: Sector };
  simulatedQuantity: number;
  estimatedTco2e: number;
  status: 'DEMO_APPROVED' | 'REVOKED';
  allocatedAt: string;
  isOfficiallyIssued: false;
  label: string;
}

// Stored quantities are integers in 1/10,000 tCO2e.
export interface AdminListing {
  _id: string;
  allocation: string;
  projectName: string;
  companyName: string;
  sector: Sector;
  state: string;
  estimatedTco2e: number;
  totalUnits: number;
  availableUnits: number;
  indicativePricePerUnit: number;
  status: 'ACTIVE' | 'PAUSED' | 'SOLD_OUT' | 'WITHDRAWN';
  listedAt: string;
}

export interface AuditEventRecord {
  _id: string;
  sequence: number;
  entityType: string;
  entityId: string;
  action: string;
  actorId: string | null;
  timestamp: string;
  hash: string;
}

export interface ChainResult {
  valid: boolean;
  eventsChecked: number;
  brokenAt?: number;
  reason?: string;
  headSequence?: number;
  headHash?: string;
}

export interface EmissionFactorRecord {
  _id: string;
  key: string;
  value: number;
  inputUnit: string;
  outputUnit: string;
  source: string;
  validFrom: string;
  validTo?: string | null;
  isActive: boolean;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface EligibleAuditor {
  userId: string;
  name: string;
  organization: string;
  accreditationId: string;
  openReviews: number;
}

export interface ExcludedAuditor {
  userId: string;
  name: string;
  organization: string;
  accreditationId: string;
  reason: string;
}

export interface EligibilityReport {
  standard: string;
  blockedReason: string | null;
  eligible: EligibleAuditor[];
  excluded: ExcludedAuditor[];
}