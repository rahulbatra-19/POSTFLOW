import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { cloudinaryEnabled, env } from "../config/env.js";
import type { UploadedImage } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface CloudinaryAsset {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  originalName: string;
}

function uploadBuffer(image: UploadedImage): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.CLOUDINARY_FOLDER,
        resource_type: "image",
        // Use Cloudinary's automatic format/quality optimisation.
        // The original asset is preserved; transformations apply on delivery.
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (err, result) => {
        if (err) {
          reject(
            new ApiError(
              502,
              `Cloudinary upload failed: ${err.message ?? "unknown error"}`,
            ),
          );
          return;
        }
        if (!result) {
          reject(new ApiError(502, "Cloudinary returned an empty response."));
          return;
        }
        resolve(result);
      },
    );
    stream.end(image.buffer);
  });
}

export function isCloudinaryEnabled(): boolean {
  return cloudinaryEnabled;
}

function assertEnabled(): void {
  if (!cloudinaryEnabled) {
    throw new ApiError(
      503,
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.",
    );
  }
}

export async function uploadImagesToCloudinary(
  images: UploadedImage[],
): Promise<CloudinaryAsset[]> {
  if (images.length === 0) return [];
  assertEnabled();

  const results = await Promise.all(images.map(uploadBuffer));
  return results.map((r, idx) => ({
    url: r.secure_url,
    publicId: r.public_id,
    width: r.width,
    height: r.height,
    format: r.format,
    bytes: r.bytes,
    originalName: images[idx]?.originalName ?? r.original_filename ?? "image",
  }));
}
