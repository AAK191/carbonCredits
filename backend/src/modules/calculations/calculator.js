const round = (value, digits) => Number(value.toFixed(digits));

const findValue = (measurements, key, phase) =>
  measurements.find((m) => m.key === key && m.phase === phase)?.value;

const periodDays = (measurements, phase) => {
  const entry = measurements.find((m) => m.key === 'reportingPeriod' && m.phase === phase);
  if (!entry?.periodStart || !entry?.periodEnd) return null;
  return (Date.parse(entry.periodEnd) - Date.parse(entry.periodStart)) / 86400000 + 1;
};

// Normalises the baseline to current production, so a company that produced more
// is not credited for reductions that only reflect higher output.
export const calculateElectricityEfficiency = ({ measurements, emissionFactor }) => {
  const baseline = {
    electricityKwh: findValue(measurements, 'electricityKwh', 'BASELINE'),
    productionQuantity: findValue(measurements, 'productionQuantity', 'BASELINE'),
  };
  const current = {
    electricityKwh: findValue(measurements, 'electricityKwh', 'CURRENT'),
    productionQuantity: findValue(measurements, 'productionQuantity', 'CURRENT'),
  };

  const values = [...Object.values(baseline), ...Object.values(current)];
  if (values.some((v) => v === undefined)) return { status: 'INCOMPLETE' };
  if (baseline.productionQuantity <= 0 || current.productionQuantity <= 0) {
    return { status: 'INCOMPLETE' };
  }

  const baselineIntensity = baseline.electricityKwh / baseline.productionQuantity;
  const currentIntensity = current.electricityKwh / current.productionQuantity;
  const adjustedBaselineKwh = baselineIntensity * current.productionQuantity;
  const avoidedKwh = adjustedBaselineKwh - current.electricityKwh;
  const reductionPercent =
    baselineIntensity > 0 ? ((baselineIntensity - currentIntensity) / baselineIntensity) * 100 : null;
  const estimatedTco2e = emissionFactor ? avoidedKwh * emissionFactor.value : null;

  const warnings = [];
  if (reductionPercent === null) {
    warnings.push('Baseline electricity is zero, so a percentage reduction cannot be calculated.');
  }
  const bDays = periodDays(measurements, 'BASELINE');
  const cDays = periodDays(measurements, 'CURRENT');
  if (bDays && cDays && Math.abs(bDays - cDays) / bDays > 0.1) {
    warnings.push(
      'Baseline and current reporting periods differ in length by more than 10%. Results may not be comparable.'
    );
  }
  if (!emissionFactor) {
    warnings.push(
      'No active grid electricity emission factor is configured, so tCO2e is not estimated.'
    );
  }

  return {
    status: 'ESTIMATED',
    method: 'ELECTRICITY_EFFICIENCY',
    label: 'Electricity efficiency',
    baseline: {
      electricityKwh: baseline.electricityKwh,
      productionQuantity: baseline.productionQuantity,
      intensityKwhPerUnit: round(baselineIntensity, 4),
    },
    current: {
      electricityKwh: current.electricityKwh,
      productionQuantity: current.productionQuantity,
      intensityKwhPerUnit: round(currentIntensity, 4),
    },
    reductionPercent: reductionPercent === null ? null : round(reductionPercent, 2),
    adjustedBaselineElectricityKwh: round(adjustedBaselineKwh, 2),
    avoidedElectricityKwh: round(avoidedKwh, 2),
    estimatedTco2e: estimatedTco2e === null ? null : round(estimatedTco2e, 4),
    emissionFactor: emissionFactor
      ? {
          key: emissionFactor.key,
          value: emissionFactor.value,
          unit: `${emissionFactor.outputUnit} per ${emissionFactor.inputUnit}`,
          source: emissionFactor.source,
          validFrom: emissionFactor.validFrom,
        }
      : null,
    warnings,
    assumptions: [
      'The baseline intensity is applied to the current production quantity to adjust for comparable production.',
      'The tCO2e figure uses the grid electricity factor active at the time of calculation.',
      'Results are internal estimates. They are not verified or officially issued carbon credits.',
    ],
  };
};

export const CALCULATION_METHODS = {
  ELECTRICITY_EFFICIENCY: {
    requiredKeys: ['electricityKwh', 'productionQuantity'],
    factorKey: 'GRID_ELECTRICITY',
    run: calculateElectricityEfficiency,
  },
};

// Returns the first method whose required measurements the challenge defines.
export const detectMethod = (requiredMeasurements) => {
  const keys = new Set(requiredMeasurements.map((m) => m.key));
  return (
    Object.entries(CALCULATION_METHODS).find(([, method]) =>
      method.requiredKeys.every((key) => keys.has(key))
    )?.[0] ?? null
  );
};