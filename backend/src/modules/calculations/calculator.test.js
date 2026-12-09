import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateElectricityEfficiency } from './calculator.js';

const measurements = [
  { key: 'electricityKwh', phase: 'BASELINE', value: 100000 },
  { key: 'productionQuantity', phase: 'BASELINE', value: 1000 },
  { key: 'electricityKwh', phase: 'CURRENT', value: 80000 },
  { key: 'productionQuantity', phase: 'CURRENT', value: 1000 },
];

test('computes intensity, reduction and avoided electricity', () => {
  const result = calculateElectricityEfficiency({ measurements, emissionFactor: null });
  assert.equal(result.status, 'ESTIMATED');
  assert.equal(result.baseline.intensityKwhPerUnit, 100);
  assert.equal(result.current.intensityKwhPerUnit, 80);
  assert.equal(result.reductionPercent, 20);
  assert.equal(result.avoidedElectricityKwh, 20000);
});

test('adjusts the baseline for different production volumes', () => {
  const adjusted = measurements.map((m) =>
    m.key === 'productionQuantity' && m.phase === 'CURRENT' ? { ...m, value: 2000 } : m
  );
  const result = calculateElectricityEfficiency({ measurements: adjusted, emissionFactor: null });
  // Baseline intensity 100 kWh/unit x current production 2000 = 200000 kWh adjusted baseline.
  assert.equal(result.adjustedBaselineElectricityKwh, 200000);
  assert.equal(result.avoidedElectricityKwh, 120000);
});

test('estimates tCO2e only when an emission factor is configured', () => {
  const factor = {
    key: 'GRID_ELECTRICITY',
    value: 0.0007,
    inputUnit: 'kWh',
    outputUnit: 'tCO2e',
    source: 'Test factor',
    validFrom: new Date('2026-01-01'),
  };
  const withFactor = calculateElectricityEfficiency({ measurements, emissionFactor: factor });
  assert.equal(withFactor.estimatedTco2e, 14);

  const withoutFactor = calculateElectricityEfficiency({ measurements, emissionFactor: null });
  assert.equal(withoutFactor.estimatedTco2e, null);
  assert.ok(withoutFactor.warnings.some((w) => w.includes('emission factor')));
});

test('reports INCOMPLETE when a value is missing', () => {
  const partial = measurements.slice(0, 3);
  const result = calculateElectricityEfficiency({ measurements: partial, emissionFactor: null });
  assert.equal(result.status, 'INCOMPLETE');
});