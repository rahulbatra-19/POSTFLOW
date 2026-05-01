import { ayrshareEnabled, env } from "../config/env.js";
import type { UploadedImage } from "../types/index.js";
import { ApiError } from "../utils/ApiError.js";

interface UploadUrlResponse {
  uploadUrl: string;
  accessUrl: string;
  contentType?: string;
}

export interface AyrshareUserStatus {
  configured: boolean;
  connectedPlatforms: string[];
  refreshRequired?: string[];
}

export interface PostToLinkedInArgs {
  content: string;
  hashtags?: string[];
  /** If provided, used directly as Ayrshare `mediaUrls`. Preferred path. */
  mediaUrls?: string[];
  /** Fallback path: when no `mediaUrls` are given, these are uploaded via Ayrshare's own /media/uploadUrl flow. */
  images?: UploadedImage[];
  visibility?: "public" | "connections" | "loggedin";
  altText?: string[];
}

export interface PostResult {
  id: string;
  status: string;
  postUrl?: string;
  raw: unknown;
}

function authHeaders(): Record<string, string> {
  if (!ayrshareEnabled) {
    throw new ApiError(
      503,
      "Ayrshare is not configured. Set AYRSHARE_API_KEY in your backend .env to enable LinkedIn publishing.",
    );
  }
  return {
    Authorization: `Bearer ${env.AYRSHARE_API_KEY}`,
  };
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function extractAyrshareError(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    const msg = (obj.message ?? obj.error ?? obj.code) as
      | string
      | string[]
      | undefined;
    if (Array.isArray(msg)) return msg.join("; ");
    if (typeof msg === "string") return msg;

    // Errors come back inside a "posts" array sometimes:
    // { posts: [{ status: "error", errors: [{ message: "..." }] }] }
    const posts = obj.posts as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(posts) && posts.length > 0) {
      const first = posts[0];
      const errors = first?.errors as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(errors) && errors.length > 0) {
        const m = errors[0]?.message;
        if (typeof m === "string") return m;
      }
      const status = first?.status;
      if (typeof status === "string" && status !== "success") return status;
    }
  }
  return fallback;
}

function buildUrl(path: string): string {
  const base = env.AYRSHARE_BASE_URL.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

async function getUploadUrl(
  fileName: string,
  contentType: string,
): Promise<UploadUrlResponse> {
  const url = new URL(buildUrl("/media/uploadUrl"));
  url.searchParams.set("fileName", fileName);
  url.searchParams.set("contentType", contentType);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: authHeaders(),
  });

  const body = await readJson(res);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      extractAyrshareError(
        body,
        `Ayrshare uploadUrl failed (HTTP ${res.status}).`,
      ),
    );
  }

  const obj = body as Partial<UploadUrlResponse> | null;
  if (!obj?.uploadUrl || !obj?.accessUrl) {
    throw new ApiError(
      502,
      "Ayrshare uploadUrl response was missing uploadUrl/accessUrl.",
    );
  }
  return {
    uploadUrl: obj.uploadUrl,
    accessUrl: obj.accessUrl,
    ...(obj.contentType ? { contentType: obj.contentType } : {}),
  };
}

async function putFile(
  uploadUrl: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: buffer,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(
      502,
      `Failed to upload image to Ayrshare storage (HTTP ${res.status}). ${text.slice(0, 200)}`,
    );
  }
}

export async function uploadImagesToAyrshare(
  images: UploadedImage[],
): Promise<string[]> {
  const accessUrls: string[] = [];
  for (const img of images) {
    const safeName =
      img.originalName.replace(/[^a-zA-Z0-9._-]/g, "_") || "image";
    const { uploadUrl, accessUrl } = await getUploadUrl(safeName, img.mimeType);
    await putFile(uploadUrl, img.buffer, img.mimeType);
    accessUrls.push(accessUrl);
  }
  return accessUrls;
}

export async function getUserStatus(): Promise<AyrshareUserStatus> {
  if (!ayrshareEnabled) {
    return { configured: false, connectedPlatforms: [] };
  }
  try {
    const res = await fetch(buildUrl("/user"), {
      method: "GET",
      headers: authHeaders(),
    });
    const body = (await readJson(res)) as Record<string, unknown> | null;
    if (!res.ok) {
      // Treat as "configured but unreachable" so the UI still indicates a problem.
      return { configured: true, connectedPlatforms: [] };
    }
    const platforms = Array.isArray(body?.activeSocialAccounts)
      ? (body!.activeSocialAccounts as unknown[]).filter(
          (p): p is string => typeof p === "string",
        )
      : [];
    const refreshRequired = Array.isArray(body?.refreshRequired)
      ? (body!.refreshRequired as unknown[]).filter(
          (p): p is string => typeof p === "string",
        )
      : [];
    return {
      configured: true,
      connectedPlatforms: platforms.map((p) => p.toLowerCase()),
      ...(refreshRequired.length
        ? { refreshRequired: refreshRequired.map((p) => p.toLowerCase()) }
        : {}),
    };
  } catch {
    return { configured: true, connectedPlatforms: [] };
  }
}

function formatLinkedInBody(content: string, hashtags?: string[]): string {
  if (!hashtags || hashtags.length === 0) return content.trim();
  const tagLine = hashtags
    .map((t) => `#${t.replace(/^#+/, "").trim()}`)
    .filter((t) => t.length > 1)
    .join(" ");
  if (!tagLine) return content.trim();
  return `${content.trim()}\n\n${tagLine}`;
}

export async function postToLinkedIn(
  args: PostToLinkedInArgs,
): Promise<PostResult> {
  authHeaders(); // throws if not configured

  // Prefer pre-hosted URLs (e.g. Cloudinary); only fall back to uploading via
  // Ayrshare's own storage if the caller didn't supply any URLs.
  let mediaUrls: string[] = [];
  if (args.mediaUrls && args.mediaUrls.length > 0) {
    mediaUrls = args.mediaUrls;
  } else if (args.images && args.images.length > 0) {
    mediaUrls = await uploadImagesToAyrshare(args.images);
  }

  const payload: Record<string, unknown> = {
    post: formatLinkedInBody(args.content, args.hashtags),
    platforms: ["linkedin"],
    ...(mediaUrls.length ? { mediaUrls } : {}),
  };

  if (args.visibility || args.altText?.length) {
    payload.linkedInOptions = {
      ...(args.visibility ? { visibility: args.visibility } : {}),
      ...(args.altText?.length ? { altText: args.altText } : {}),
    };
  }
  console.log("payload", payload);

  const res = await fetch(buildUrl("/post"), {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const body = await readJson(res);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      extractAyrshareError(body, `Ayrshare post failed (HTTP ${res.status}).`),
    );
  }

  const obj = (body ?? {}) as Record<string, unknown>;
  const posts = obj.posts as Array<Record<string, unknown>> | undefined;
  const linkedInResult = posts?.find(
    (p) => (p.platform ?? "").toString().toLowerCase() === "linkedin",
  );

  if (linkedInResult && linkedInResult.status !== "success") {
    throw new ApiError(
      502,
      extractAyrshareError(
        body,
        "LinkedIn rejected the post. Check the Ayrshare dashboard for details.",
      ),
    );
  }

  return {
    id: String(obj.id ?? linkedInResult?.id ?? ""),
    status: String(obj.status ?? linkedInResult?.status ?? "success"),
    ...(typeof linkedInResult?.postUrl === "string"
      ? { postUrl: linkedInResult.postUrl }
      : {}),
    raw: body,
  };
}
