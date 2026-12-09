import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEvidenceFile } from './fileSignature.js';
import { ApiError } from './ApiError.js';

test('accepts a PDF with a .pdf extension', () => {
  const result = validateEvidenceFile(Buffer.from('%PDF-1.4 test content'), 'bill.pdf');
  assert.equal(result.ext, 'pdf');
});

test('accepts a CSV with a header row', () => {
  const result = validateEvidenceFile(Buffer.from('month,kwh\nJan,1200\n'), 'bill.csv');
  assert.equal(result.mime, 'text/csv');
});

test('rejects a CSV renamed to .pdf', () => {
  assert.throws(
    () => validateEvidenceFile(Buffer.from('a,b\n1,2\n'), 'bill.pdf'),
    (err) => err instanceof ApiError && err.statusCode === 415
  );
});

test('rejects unknown binary content', () => {
  assert.throws(
    () => validateEvidenceFile(Buffer.from([0, 1, 2, 3]), 'file.bin'),
    (err) => err instanceof ApiError && err.statusCode === 415
  );
});