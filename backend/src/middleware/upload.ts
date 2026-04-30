import multer from "multer";
import { env } from "../config/env.js";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_IMAGE_SIZE_MB * 1024 * 1024,
    files: env.MAX_IMAGES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(
        new Error(
          `Unsupported image type "${file.mimetype}". Allowed: jpeg, png, webp, gif.`,
        ),
      );
      return;
    }
    cb(null, true);
  },
});
