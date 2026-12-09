export const LIFECYCLE_STAGES = [
  {
    key: 'EVIDENCE',
    label: 'Draft / Evidence Collection',
    owner: 'Factory',
    description: 'Log baseline and current emissions data and upload supporting documents.',
  },
  {
    key: 'METHODOLOGY',
    label: 'Methodology & Eligibility Check',
    owner: 'Factory',
    description: 'Confirm the applicable standard and methodology for this project.',
  },
  {
    key: 'VVB_AUDIT',
    label: 'Independent VVB Audit',
    owner: 'Independent VVB',
    description: 'The accredited verifier reviews evidence and conducts its own verification.',
  },
  {
    key: 'REGISTRY',
    label: 'Registry Submission & Credit Issuance',
    owner: 'Standard / Registry',
    description: 'The verification report goes to the registry, which decides whether credits are issued.',
  },
  {
    key: 'MARKETPLACE',
    label: 'Listed on Marketplace',
    owner: 'Project owner',
    description: 'Issued credits are offered to corporate buyers.',
  },
] as const;

export type StageKey = (typeof LIFECYCLE_STAGES)[number]['key'];

// Maps an assignment to its current stage. Listed credits are checked separately.
export function assignmentStage(status: string, targetStandard?: string, listed = false): StageKey {
  if (listed) return 'MARKETPLACE';
  if (status === 'CLEARED') return 'REGISTRY';
  if (status === 'SUBMITTED') return 'VVB_AUDIT';
  if (targetStandard && targetStandard !== 'UNDECIDED') return 'METHODOLOGY';
  return 'EVIDENCE';
}

// Auditor-facing review states. Avoids implying CarbonBridge employs the auditor.
export const REVIEW_STATE_LABELS: Record<string, string> = {
  NOT_STARTED: 'Awaiting VVB review',
  IN_REVIEW: 'Under review',
  CHANGES_REQUESTED: 'Clarification requested',
  UNCLEAR: 'Clarification requested',
  CLEARED: 'Verification report submitted: positive',
  REJECTED: 'Verification report submitted: negative',
};

export const TARGET_STANDARD_LABELS: Record<string, string> = {
  UNDECIDED: 'Not yet selected',
  VERRA_VCS: 'Verra VCS',
  GOLD_STANDARD: 'Gold Standard',
  CDM: 'CDM (Clean Development Mechanism)',
  OTHER: 'Other standard',
};