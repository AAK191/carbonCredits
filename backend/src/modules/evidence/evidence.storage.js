import { cloudinary, cloudinaryEnabled } from '../../config/cloudinary.js';
import { ApiError } from '../../utils/ApiError.js';

const ensureConfigured = () => {
  if (!cloudinaryEnabled) {
    throw new ApiError(503, 'Evidence storage is not configured. Add Cloudinary credentials to backend/.env.');
  }
};

// "raw" stores the exact bytes that were hashed. "authenticated" keeps the asset
// off public delivery URLs, so it can only be fetched with a signed request.
export const storePrivateFile = (buffer, publicId) => {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'raw',
        type: 'authenticated',
        overwrite: false,
        use_filename: false,
        unique_filename: false,
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });
};

// A signed URL valid for 60 seconds. The server uses it immediately and never returns it to the browser.
export const createTemporaryDownloadUrl = (publicId) => {
  ensureConfigured();

  return cloudinary.utils.private_download_url(publicId, '', {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60,
  });
};