export const PLATFORMS = ["linkedin", "twitter", "instagram"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const TONES = [
  "marketing",
  "professional",
  "casual",
  "inspirational",
  "educational",
  "humorous",
  "storytelling",
] as const;
export type Tone = (typeof TONES)[number];

export interface PlatformPost {
  platform: Platform;
  content: string;
  hashtags: string[];
  charCount: number;
  withinLimit: boolean;
  notes?: string;
}

export interface RewriteRequest {
  content: string;
  tone: Tone;
  platforms: Platform[];
  audience?: string;
  callToAction?: string;
}

export interface UploadedImageRef {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  originalName: string;
}

export interface RewriteResponse {
  model: string;
  usedVision: boolean;
  imagesProcessed: number;
  tone: Tone;
  posts: PlatformPost[];
  images: UploadedImageRef[];
}

export interface UploadedImage {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
}
