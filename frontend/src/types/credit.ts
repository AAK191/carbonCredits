export interface CreditAllocationView {
  _id: string;
  simulatedQuantity: number;
  estimatedTco2e: number;
  unit: string;
  status: 'DEMO_APPROVED' | 'REVOKED';
  isOfficiallyIssued: false;
  label: string;
  allocatedAt: string;
  assignment: {
    challenge: { code: string; title: string; category: string };
  };
}

export interface CreditTotals {
  simulatedQuantity: number;
}