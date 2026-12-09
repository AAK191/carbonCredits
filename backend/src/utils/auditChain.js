import { sha256Hex } from './crypto.js';

// The first event's previous hash. It has no predecessor.
export const GENESIS_HASH = '0'.repeat(64);

// Sorts object keys at every level, so the same event always serializes to the same string.
export const canonicalize = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const body = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`)
      .join(',');
    return `{${body}}`;
  }
  return JSON.stringify(value) ?? 'null';
};

// H(n) = SHA256(H(n-1) + canonical_event_data)
export const computeEventHash = (previousHash, eventData) =>
  sha256Hex(previousHash + canonicalize(eventData));