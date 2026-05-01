export const PLATFORMS = ["linkedin", "twitter", "instagram"] as const
export type Platform = (typeof PLATFORMS)[number]

export const TONES = [
  "marketing",
  "professional",
  "casual",
  "inspirational",
  "educational",
  "humorous",
  "storytelling",
] as const
export type Tone = (typeof TONES)[number]

export const TONE_LABELS: Record<Tone, string> = {
  marketing: "Marketing",
  professional: "Professional",
  casual: "Casual",
  inspirational: "Inspirational",
  educational: "Educational",
  humorous: "Humorous",
  storytelling: "Storytelling",
}

export interface PlatformPost {
  platform: Platform
  content: string
  hashtags: string[]
  charCount: number
  withinLimit: boolean
  notes?: string
}

export interface UploadedImageRef {
  url: string
  publicId?: string
  width?: number
  height?: number
  format?: string
  bytes?: number
  originalName: string
}

export interface RewriteResponse {
  model: string
  usedVision: boolean
  imagesProcessed: number
  tone: Tone
  posts: PlatformPost[]
  images: UploadedImageRef[]
}

export interface RewriteParams {
  content: string
  tone: Tone
  platforms?: Platform[]
  audience?: string
  callToAction?: string
  images?: File[]
}

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:8787"

interface ApiErrorBody {
  error?: { message?: string; details?: unknown }
}

export class ApiError extends Error {
  status: number
  details?: unknown
  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.details = details
  }
}

async function parseError(res: Response): Promise<ApiError> {
  let body: ApiErrorBody | null = null
  try {
    body = (await res.json()) as ApiErrorBody
  } catch {
    /* non-JSON response */
  }
  const message =
    body?.error?.message || `Request failed with status ${res.status}`
  return new ApiError(res.status, message, body?.error?.details)
}

export async function rewritePost(
  params: RewriteParams,
): Promise<RewriteResponse> {
  const { content, tone, platforms, audience, callToAction, images } = params
  const useMultipart = (images?.length ?? 0) > 0

  let res: Response
  if (useMultipart) {
    const fd = new FormData()
    fd.append("content", content)
    fd.append("tone", tone)
    if (platforms?.length) fd.append("platforms", platforms.join(","))
    if (audience) fd.append("audience", audience)
    if (callToAction) fd.append("callToAction", callToAction)
    images!.forEach((file) => fd.append("images", file))
    res = await fetch(`${API_BASE_URL}/api/rewrite`, {
      method: "POST",
      body: fd,
    })
  } else {
    res = await fetch(`${API_BASE_URL}/api/rewrite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        tone,
        platforms,
        audience,
        callToAction,
      }),
    })
  }

  if (!res.ok) throw await parseError(res)
  return (await res.json()) as RewriteResponse
}

export interface HealthResponse {
  status: string
  textModel: string
  visionModel: string
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/health`)
  if (!res.ok) throw await parseError(res)
  return (await res.json()) as HealthResponse
}

export interface PlatformConnection {
  connected: boolean
  refreshRequired: boolean
}

export interface IntegrationsStatus {
  ayrshare: {
    configured: boolean
    dashboardUrl: string
  }
  platforms: Record<Platform, PlatformConnection>
}

export async function getIntegrationsStatus(): Promise<IntegrationsStatus> {
  const res = await fetch(`${API_BASE_URL}/api/integrations/status`)
  if (!res.ok) throw await parseError(res)
  return (await res.json()) as IntegrationsStatus
}

export interface LinkedInPostResult {
  id: string
  status: string
  postUrl?: string
}

export interface PostToLinkedInParams {
  content: string
  hashtags?: string[]
  /** Pre-hosted image URLs (e.g. Cloudinary). Preferred. */
  imageUrls?: string[]
  /** Fallback: raw files (backend will host them on Cloudinary or Ayrshare). */
  images?: File[]
  visibility?: "public" | "connections" | "loggedin"
  altText?: string[]
}

export async function postToLinkedIn(
  params: PostToLinkedInParams,
): Promise<LinkedInPostResult> {
  const { content, hashtags, imageUrls, images, visibility, altText } = params
  const useMultipart = (images?.length ?? 0) > 0

  let res: Response
  if (useMultipart) {
    const fd = new FormData()
    fd.append("content", content)
    if (hashtags?.length) fd.append("hashtags", hashtags.join(","))
    if (imageUrls?.length) fd.append("imageUrls", imageUrls.join(","))
    if (visibility) fd.append("visibility", visibility)
    if (altText?.length) fd.append("altText", altText.join(","))
    images!.forEach((file) => fd.append("images", file))

    res = await fetch(`${API_BASE_URL}/api/post/linkedin`, {
      method: "POST",
      body: fd,
    })
  } else {
    res = await fetch(`${API_BASE_URL}/api/post/linkedin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        hashtags,
        imageUrls,
        visibility,
        altText,
      }),
    })
  }

  if (!res.ok) throw await parseError(res)
  return (await res.json()) as LinkedInPostResult
}
