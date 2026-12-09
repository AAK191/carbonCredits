import * as evidenceService from './evidence.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const download = asyncHandler(async (req, res) => {
  const evidence = await evidenceService.getDownloadTarget(req.user, req.params.id);
  const buffer = await evidenceService.fetchEvidenceFile(evidence);

  const safeName = evidence.originalName.replace(/[^\w.-]+/g, '_');

  res.set({
    'Content-Type': evidence.mimeType,
    'Content-Length': buffer.length,
    'Content-Disposition': `attachment; filename="${safeName}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(buffer);
});