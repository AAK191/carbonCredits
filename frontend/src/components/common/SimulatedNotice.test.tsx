import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SimulatedNotice } from './SimulatedNotice';

describe('SimulatedNotice', () => {
  it('states that credits are not officially issued', () => {
    render(<SimulatedNotice />);
    expect(screen.getByText('SIMULATED CARBON CREDITS — NOT OFFICIALLY ISSUED.')).toBeTruthy();
  });
});