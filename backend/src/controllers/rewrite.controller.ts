import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { generateRewrites } from "../services/groq.service.js";
import {
  isCloudinaryEnabled,
  uploadImagesToCloudinary,
} from "../services/cloudinary.service.js";
import {
  PLATFORMS,
  TONES,
  type Platform,
  type Tone,
  type UploadedImage,
  type UploadedImageRef,
} from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";

const StringList = z
  .union([
    z.array(z.string()),
    z.string().transform((s) =>
      s
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean),
    ),
  ])
  .transform((arr) => arr.map((s) => s.toLowerCase()));

const RewriteBodySchema = z.object({
  content: z
    .string({ required_error: "content is required" })
    .min(3, "content must be at least 3 characters")
    .max(8000, "content must be 8000 characters or fewer"),
  tone: z
    .string()
    .default("professional")
    .transform((s) => s.toLowerCase())
    .refine((s): s is Tone => (TONES as readonly string[]).includes(s), {
      message: `tone must be one of: ${TONES.join(", ")}`,
    }),
  platforms: StringList.default(["linkedin", "twitter", "instagram"]).refine(
    (arr) =>
      arr.length > 0 &&
      arr.every((p) => (PLATFORMS as readonly string[]).includes(p)),
    {
      message: `platforms must be a non-empty subset of: ${PLATFORMS.join(", ")}`,
    },
  ),
  audience: z.string().max(200).optional(),
  callToAction: z.string().max(200).optional(),
});

function filesToImages(req: Request): UploadedImage[] {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  return files.map((f) => ({
    buffer: f.buffer,
    mimeType: f.mimetype,
    originalName: f.originalname,
    sizeBytes: f.size,
  }));
}

export async function postRewrite(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = RewriteBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, "Invalid request body.", parsed.error.flatten());
    }

    const { content, tone, audience, callToAction } = parsed.data;
    const platforms = parsed.data.platforms as Platform[];
    const rawImages = filesToImages(req);

    // If Cloudinary is configured, push images there first and reuse the
    // hosted URLs for both Groq vision and any later publishing steps.
    // Otherwise fall back to base64 data URLs (works only with Groq, not Ayrshare).
    let images: UploadedImageRef[] = [];
    if (rawImages.length > 0) {
      if (isCloudinaryEnabled()) {
        const assets = await uploadImagesToCloudinary(rawImages);
        images = assets.map((a) => ({
          url: a.url,
          publicId: a.publicId,
          width: a.width,
          height: a.height,
          format: a.format,
          bytes: a.bytes,
          originalName: a.originalName,
        }));
      } else {
        images = rawImages.map((img) => ({
          url: `data:${img.mimeType};base64,${img.buffer.toString("base64")}`,
          originalName: img.originalName,
        }));
      }
    }

    const result = await generateRewrites({
      content,
      tone,
      platforms,
      ...(audience ? { audience } : {}),
      ...(callToAction ? { callToAction } : {}),
      images,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function getMetadata(_req: Request, res: Response): void {
  res.json({
    platforms: PLATFORMS,
    tones: TONES,
    limits: {
      maxContentChars: 8000,
      twitterMaxChars: 280,
    },
  });
}
