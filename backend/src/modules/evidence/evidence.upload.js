import multer from 'multer';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

// Files are held in memory so the hash is computed from the exact uploaded bytes.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.EVIDENCE_MAX_MB * 1024 * 1024,
    files: 1,
    fields: 5,
  },
});

export const uploadSingleEvidence = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(413, `File exceeds the ${env.EVIDENCE_MAX_MB} MB limit`));
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(new ApiError(400, 'Upload exactly one file in the "file" field'));
    }
    return next(new ApiError(400, 'Could not read the uploaded file'));
  });
};