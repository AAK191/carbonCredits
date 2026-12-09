import type { AssignmentStatus, Challenge } from './challenge';

export type MeasurementPhase = 'BASELINE' | 'CURRENT';

export interface MeasurementEntry {
  key: string;
  phase: MeasurementPhase;
  value?: number | string;
  periodStart?: string;
  periodEnd?: string;
}

export interface Submission {
  _id: string;
  assignment: string;
  cycle: number;
  status: 'DRAFT' | 'SUBMITTED';
  measurements: MeasurementEntry[];
  submittedAt?: string;
}

export interface EvidenceFile {
  _id: string;
  documentType: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  version: number;
  status: 'ACTIVE' | 'SUPERSEDED';
  supersedes?: string | null;
  uploadedAt: string;
}

export interface CalculationResult {
  status: 'ESTIMATED' | 'INCOMPLETE' | 'NOT_SUPPORTED';
  message?: string;
  method?: string;
  label?: string;
  baseline?: { electricityKwh: number; productionQuantity: number; intensityKwhPerUnit: number };
  current?: { electricityKwh: number; productionQuantity: number; intensityKwhPerUnit: number };
  reductionPercent?: number | null;
  adjustedBaselineElectricityKwh?: number;
  avoidedElectricityKwh?: number;
  estimatedTco2e?: number | null;
  emissionFactor?: {
    key: string;
    value: number;
    unit: string;
    source: string;
    validFrom: string;
  } | null;
  warnings?: string[];
  assumptions?: string[];
}

export interface Workspace {
  assignment: {
    _id: string;
    status: AssignmentStatus;
    challenge: string;
    targetStandard?: string;
  };
  challenge: Challenge;
  submission: Submission;
  evidence: EvidenceFile[];
  calculation: CalculationResult;
  lastReview?: {
    cycle: number;
    decision: 'CLEARED' | 'CHANGES_REQUESTED' | 'UNCLEAR' | 'REJECTED';
    comment: string;
    decidedAt: string;
  } | null;
}