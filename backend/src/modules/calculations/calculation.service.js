import { EmissionFactor } from '../../models/EmissionFactor.js';
import { CALCULATION_METHODS, detectMethod } from './calculator.js';
import { appendAuditEvent } from '../audit/audit.service.js';

export const getActiveEmissionFactor = (key, at = new Date()) =>
  EmissionFactor.findOne({
    key,
    isActive: true,
    validFrom: { $lte: at },
    $or: [{ validTo: null }, { validTo: { $gte: at } }],
  })
    .sort({ validFrom: -1 })
    .lean();

export const runCalculation = async (challenge, measurements) => {
  const methodKey = detectMethod(challenge.requiredMeasurements);
  if (!methodKey) {
    return {
      status: 'NOT_SUPPORTED',
      message:
        'Automatic estimation is not available for this challenge yet. You can still submit evidence for review.',
    };
  }
  const method = CALCULATION_METHODS[methodKey];
  const emissionFactor = await getActiveEmissionFactor(method.factorKey);
  return method.run({ measurements, emissionFactor });
};

export const createEmissionFactor = async (user, data) => {
  const factor = await EmissionFactor.create({ ...data, createdBy: user._id });

  await appendAuditEvent({
    entityType: 'EMISSION_FACTOR',
    entityId: factor._id,
    action: 'EMISSION_FACTOR_RECORDED',
    actorId: user._id,
    details: {
      key: factor.key,
      value: factor.value,
      source: factor.source,
      validFrom: factor.validFrom,
    },
  });

  return factor.toObject();
};

export const listEmissionFactors = () =>
  EmissionFactor.find().sort({ key: 1, validFrom: -1 }).lean();
