import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ListingCard } from './ListingCard';
import type { Listing } from '../../types/marketplace';

const listing: Listing = {
  _id: 'abc123',
  projectName: 'Demo Project',
  companyName: 'Demo Co (Demo)',
  sector: 'SUGAR_MANUFACTURING',
  state: 'Karnataka',
  district: 'Belagavi',
  challenge: { code: 'EE-001', title: 'Electricity', category: 'ENERGY_EFFICIENCY', objective: 'Reduce' },
  estimatedTco2e: 12.5,
  totalQuantity: 10,
  availableQuantity: 4,
  pricePerUnit: 500,
  status: 'ACTIVE',
  auditDecision: 'CLEARED',
  evidenceVerification: { integrityPassed: true, documentCount: 2 },
  listedAt: '2026-01-01T00:00:00.000Z',
  isOfficiallyIssued: false,
  label: 'SIMULATED CARBON CREDITS — NOT OFFICIALLY ISSUED',
};

describe('ListingCard', () => {
  it('marks the listing as simulated and shows the auditor outcome', () => {
    render(
      <MemoryRouter>
        <ListingCard listing={listing} basePath="/marketplace" />
      </MemoryRouter>
    );
    expect(screen.getByText('Simulated')).toBeTruthy();
    expect(screen.getByText('Auditor review: cleared')).toBeTruthy();
  });

  it('never presents a listing as officially issued', () => {
    render(
      <MemoryRouter>
        <ListingCard listing={listing} basePath="/marketplace" />
      </MemoryRouter>
    );
    expect(screen.queryByText(/officially issued carbon credit/i)).toBeNull();
  });
});