import path from 'node:path';
import { ApiError } from './ApiError.js';

const startsWith = (buffer, bytes) => bytes.every((byte, i) => buffer[i] === byte);

// CSV has no signature, so require plain UTF-8 text with no NUL bytes and a
// header row containing a comma.
const isCsv = (buffer) => {
  if (buffer.subarray(0, 8192).includes(0)) return false;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    const firstLine = text.split(/\r?\n/)[0] ?? '';
    return firstLine.includes(',');
  } catch {
    return false;
  }
};

const EXTENSIONS_BY_TYPE = {
  pdf: ['pdf'],
  jpg: ['jpg', 'jpeg'],
  png: ['png'],
  csv: ['csv'],
};

const detectType = (buffer) => {
  if (startsWith(buffer, [0x25, 0x50, 0x44, 0x46])) return { ext: 'pdf', mime: 'application/pdf' };
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return { ext: 'jpg', mime: 'image/jpeg' };
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (isCsv(buffer)) return { ext: 'csv', mime: 'text/csv' };
  return null;
};

export const validateEvidenceFile = (buffer, originalName) => {
  const detected = detectType(buffer);
  if (!detected) {
    throw new ApiError(415, 'Unsupported or unreadable file. Upload a PDF, JPG, PNG or CSV.');
  }

  const claimedExt = path.extname(originalName).slice(1).toLowerCase();
  if (!EXTENSIONS_BY_TYPE[detected.ext].includes(claimedExt)) {
    throw new ApiError(
      415,
      `The file contents do not match its extension (.${claimedExt || 'none'}).`
    );
  }

  return detected;
};