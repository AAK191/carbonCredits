import { AuditEvent } from '../../models/AuditEvent.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';
import { GENESIS_HASH, computeEventHash } from '../../utils/auditChain.js';

const MAX_APPEND_ATTEMPTS = 5;
const VERIFY_BATCH_SIZE = 500;

// The unique index on "sequence" serialises writers. If two requests pick the same
// next sequence, one insert fails with E11000 and the loser reads the new head and retries.
export const appendAuditEvent = async ({ entityType, entityId, action, actorId = null, details = {} }) => {
  for (let attempt = 0; attempt < MAX_APPEND_ATTEMPTS; attempt++) {
    const last = await AuditEvent.findOne().sort({ sequence: -1 }).select('sequence hash').lean();
    const sequence = (last?.sequence ?? 0) + 1;
    const previousHash = last?.hash ?? GENESIS_HASH;

    // Round-trip through JSON so ObjectIds and dates become the same strings they will be when read back.
    const eventData = JSON.parse(
      JSON.stringify({
        sequence,
        entityType,
        entityId: String(entityId),
        action,
        actorId: actorId ? String(actorId) : null,
        details,
        timestamp: new Date().toISOString(),
      })
    );

    const hash = computeEventHash(previousHash, eventData);

    try {
      return await AuditEvent.create({ ...eventData, previousHash, hash });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  throw new ApiError(503, 'The audit log is busy. Please retry the request.');
};

// Recomputes every hash from the first event forward. Any edit breaks the chain at that point.
export const verifyChain = async () => {
  let previousHash = GENESIS_HASH;
  let lastSequence = 0;
  let checked = 0;

  for (;;) {
    const batch = await AuditEvent.find({ sequence: { $gt: lastSequence } })
      .sort({ sequence: 1 })
      .limit(VERIFY_BATCH_SIZE)
      .lean();
    if (batch.length === 0) break;

    for (const event of batch) {
      if (event.sequence !== lastSequence + 1) {
        return { valid: false, eventsChecked: checked, brokenAt: event.sequence, reason: 'Sequence gap or duplicate' };
      }
      if (event.previousHash !== previousHash) {
        return { valid: false, eventsChecked: checked, brokenAt: event.sequence, reason: 'Previous-hash link does not match' };
      }

      const eventData = JSON.parse(
        JSON.stringify({
          sequence: event.sequence,
          entityType: event.entityType,
          entityId: event.entityId,
          action: event.action,
          actorId: event.actorId,
          details: event.details,
          timestamp: event.timestamp,
        })
      );

      if (computeEventHash(previousHash, eventData) !== event.hash) {
        return { valid: false, eventsChecked: checked, brokenAt: event.sequence, reason: 'Event content does not match its hash' };
      }

      previousHash = event.hash;
      lastSequence = event.sequence;
      checked += 1;
    }
  }

  return { valid: true, eventsChecked: checked, headSequence: lastSequence, headHash: previousHash };
};

export const getHead = () =>
  AuditEvent.findOne().sort({ sequence: -1 }).select('sequence hash timestamp').lean();

export const listEvents = async ({ page, limit, entityType }) => {
  const filter = entityType ? { entityType } : {};
  const [events, total] = await Promise.all([
    AuditEvent.find(filter).sort({ sequence: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditEvent.countDocuments(filter),
  ]);
  return { events, pagination: buildPagination({ page, limit, total }) };
};