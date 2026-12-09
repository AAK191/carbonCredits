import crypto from 'node:crypto';

export const sha256Hex = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');