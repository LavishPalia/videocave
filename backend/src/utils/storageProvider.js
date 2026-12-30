import {
  deleteFromCloudinary,
  uploadOnCloudinary,
} from "./upload.cloudinary.js";

/**
 * Storage provider abstraction so VideoCave can switch beyond Cloudinary's
 * 100 MB free-tier cap (e.g. Cloudflare R2, AWS S3 + CloudFront, Bunny Stream,
 * or Mux) via STORAGE_PROVIDER without rewriting controllers.
 *
 * Supported env vars (for future S3-compatible / R2 adapter):
 *   STORAGE_PROVIDER = "cloudinary" | "r2" | "s3"
 *   R2_ENDPOINT / R2_BUCKET / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_PUBLIC_URL
 */
export const getActiveStorageProvider = () =>
  (process.env.STORAGE_PROVIDER || "cloudinary").toLowerCase();

export const uploadMedia = async (localFilePath) => {
  const provider = getActiveStorageProvider();

  if (provider === "cloudinary") {
    return uploadOnCloudinary(localFilePath);
  }

  throw new Error(
    `Storage provider "${provider}" is not yet configured. Install @aws-sdk/client-s3 and add R2/S3 credentials to enable >100 MB direct multipart uploads.`
  );
};

export const deleteMedia = async (url, resourceType = "video") => {
  const provider = getActiveStorageProvider();

  if (provider === "cloudinary") {
    return deleteFromCloudinary(url, resourceType);
  }

  console.warn(`deleteMedia skipped for unconfigured provider "${provider}"`);
  return null;
};
