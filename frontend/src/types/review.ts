import type { Challenge } from './challenge';
import type { CalculationResult, EvidenceFile, MeasurementEntry } from './submission';

export const REVIEW_DECISIONS = ['CLEARED', 'CHANGES_REQUESTED', 'UNCLEAR', 'REJECTED'] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];
export type ReviewStatus = ReviewDecision | 'NOT_STARTED' | 'IN_REVIEW';

export const CHECKLIST_ITEMS = [
  { key: 'requiredDocumentsProvided', label: 'Required documents are provided' },
  { key: 'documentsReadable', label: 'Documents are readable' },
  { key: 'baselineSupported', label: 'Baseline data is supported by evidence' },
  { key: 'currentSupported', label: 'Current measurements are supported by evidence' },
  { key: 'productionSupported', label: 'Production data is supported by records' },
  { key: 'calculationsChecked', label: 'Calculations have been checked' },
] as const;

export type ChecklistKey = (typeof CHECKLIST_ITEMS)[number]['key'];
export type Checklist = Record<ChecklistKey, boolean>;

export type IntegrityResult = 'INTEGRITY_PASSED' | 'INTEGRITY_MISMATCH' | 'VERIFICATION_FAILED';

export interface IntegrityCheck {
  evidenceId: string;
  documentType: string;
  version: number;
  storedHash: string;
  computedHash: string | null;
  result: IntegrityResult;
  checkedAt: string;
}

export interface AuditorDashboard {
  assigned: number;
  pending: number;
  completed: number;
  cleared: number;
  changesRequested: number;
  rejected: number;
}

export interface AssignedItem {
  submissionId: string;
  cycle: number;
  assignedAt?: string;
  submittedAt?: string;
  challenge: Pick<Challenge, 'code' | 'title' | 'category'>;
  company: { companyName: string; sector: string; state: string; district: string };
  reviewStatus: ReviewStatus;
  decision: ReviewDecision | null;
  decidedAt?: string | null;
}

export interface AuditorProfile {
  _id: string;
  user: string;
  organization: string;
  accreditationId?: string;
  isVerified: boolean;
  verifiedAt?: string;
  specializations: string[];
  yearsOfExperience: number;
  location: string;
}

export interface AuditorProfilePayload {
  specializations: string[];
  yearsOfExperience: number;
  location: string;
}

export interface ReviewDetail {
  submission: {
    _id: string;
    cycle: number;
    status: 'DRAFT' | 'SUBMITTED';
    measurements: MeasurementEntry[];
    calculation: CalculationResult;
    submittedAt?: string;
  };
  assignment: { _id: string; status: string };
  challenge: Challenge;
  company: { companyName: string; sector: string; companySize: string; registrationNumber: string; state: string; district: string };
  review: {
    decision: ReviewDecision | null;
    comment?: string;
    decidedAt?: string;
    integritySnapshot?: IntegrityCheck[];
  } | null;
  evidence: EvidenceFile[];
  history: { cycle: number; decision: ReviewDecision | null; comment?: string; decidedAt?: string }[];
}