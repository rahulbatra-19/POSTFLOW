import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ayrshareEnabled } from "../config/env.js";
import {
  getUserStatus,
  postToLinkedIn,
} from "../services/ayrshare.service.js";
import {
  isCloudinaryEnabled,
  uploadImagesToCloudinary,
} from "../services/cloudinary.service.js";
import { PLATFORMS, type Platform, type UploadedImage } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";

const AYRSHARE_DASHBOARD_URL = "https://app.ayrshare.com/social-accounts";

// Ayrshare sometimes uses different ids (e.g. "x" for Twitter). Map to ours.
function normalizeAyrsharePlatform(name: string): Platform | null {
  const lower = name.toLowerCase();
  if (lower === "linkedin") return "linkedin";
  if (lower === "twitter" || lower === "x") return "twitter";
  if (lower === "instagram") return "instagram";
  return null;
}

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
  .optional();

const PostLinkedInBody = z.object({
  content: z
    .string({ required_error: "content is required" })
    .min(1)
    .max(3000, "LinkedIn posts must be 3000 characters or fewer"),
  hashtags: StringList,
  altText: StringList,
  /** Pre-hosted image URLs (e.g. Cloudinary). Preferred over re-uploading. */
  imageUrls: StringList,
  visibility: z.enum(["public", "connections", "loggedin"]).optional(),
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

export async function postLinkedInController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = PostLinkedInBody.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(400, "Invalid request body.", parsed.error.flatten());
    }
    const { content, hashtags, altText, visibility, imageUrls } = parsed.data;
    const files = filesToImages(req);

    // Resolve mediaUrls: prefer URLs supplied by caller; otherwise upload any
    // attached files to Cloudinary; last resort, let Ayrshare host them.
    let mediaUrls: string[] = imageUrls ?? [];
    let imagesForAyrshareFallback: UploadedImage[] = [];
    if (mediaUrls.length === 0 && files.length > 0) {
      if (isCloudinaryEnabled()) {
        const assets = await uploadImagesToCloudinary(files);
        mediaUrls = assets.map((a) => a.url);
      } else {
        imagesForAyrshareFallback = files;
      }
    }
    console.log(mediaUrls);

    const result = await postToLinkedIn({
      content,
      ...(hashtags ? { hashtags } : {}),
      ...(altText ? { altText } : {}),
      ...(visibility ? { visibility } : {}),
      ...(mediaUrls.length ? { mediaUrls } : {}),
      ...(imagesForAyrshareFallback.length
        ? { images: imagesForAyrshareFallback }
        : {}),
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getIntegrationsStatus(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const emptyPlatforms = Object.fromEntries(
      PLATFORMS.map((p) => [p, { connected: false, refreshRequired: false }]),
    ) as Record<Platform, { connected: boolean; refreshRequired: boolean }>;

    if (!ayrshareEnabled) {
      res.json({
        ayrshare: { configured: false, dashboardUrl: AYRSHARE_DASHBOARD_URL },
        platforms: emptyPlatforms,
      });
      return;
    }

    const status = await getUserStatus();
    const connectedSet = new Set(
      status.connectedPlatforms
        .map(normalizeAyrsharePlatform)
        .filter((p): p is Platform => p !== null),
    );
    const refreshSet = new Set(
      (status.refreshRequired ?? [])
        .map(normalizeAyrsharePlatform)
        .filter((p): p is Platform => p !== null),
    );

    const platforms = Object.fromEntries(
      PLATFORMS.map((p) => [
        p,
        {
          connected: connectedSet.has(p),
          refreshRequired: refreshSet.has(p),
        },
      ]),
    ) as Record<Platform, { connected: boolean; refreshRequired: boolean }>;

    res.json({
      ayrshare: { configured: true, dashboardUrl: AYRSHARE_DASHBOARD_URL },
      platforms,
    });
  } catch (err) {
    next(err);
  }
}
