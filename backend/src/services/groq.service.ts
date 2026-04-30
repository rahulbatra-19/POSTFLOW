import Groq from "groq-sdk";
import { env } from "../config/env.js";
import {
  type Platform,
  type PlatformPost,
  type RewriteResponse,
  type Tone,
  type UploadedImage,
} from "../types/index.js";
import { buildUserPrompt, SYSTEM_PROMPT } from "../prompts/platformPrompts.js";
import { ApiError } from "../utils/ApiError.js";

const groq = new Groq({ apiKey: env.GROQ_API_KEY });

const PLATFORM_HARD_LIMITS: Record<Platform, number> = {
  linkedin: 3000,
  twitter: 280,
  instagram: 2200,
};

interface GenerateArgs {
  content: string;
  tone: Tone;
  platforms: Platform[];
  audience?: string;
  callToAction?: string;
  images: UploadedImage[];
}

interface RawModelPost {
  platform: string;
  content: string;
  hashtags?: string[];
  notes?: string;
}

interface RawModelOutput {
  posts: RawModelPost[];
}

function imageToDataUrl(image: UploadedImage): string {
  const base64 = image.buffer.toString("base64");
  return `data:${image.mimeType};base64,${base64}`;
}

function safeParseJson(text: string): RawModelOutput {
  const trimmed = text.trim();
  // Strip code fences if the model added them despite instructions.
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as RawModelOutput;
  } catch {
    // Last-ditch: extract the largest {...} block.
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as RawModelOutput;
      } catch {
        // fall through
      }
    }
    throw new ApiError(
      502,
      "The AI returned a response that was not valid JSON. Please try again.",
    );
  }
}

function normalizeHashtag(tag: string): string {
  return tag
    .toString()
    .trim()
    .replace(/^#+/, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function finalizePost(
  raw: RawModelPost,
  expectedPlatform: Platform,
): PlatformPost {
  const hashtags = Array.isArray(raw.hashtags)
    ? raw.hashtags
        .map(normalizeHashtag)
        .filter((t) => t.length > 0 && /^[\p{L}\p{N}_]+$/u.test(t))
    : [];

  let content = (raw.content ?? "").toString().trim();

  // Hard-cap Twitter length defensively.
  if (expectedPlatform === "twitter" && content.length > 280) {
    content = content.slice(0, 277).trimEnd() + "...";
  }

  const limit = PLATFORM_HARD_LIMITS[expectedPlatform];
  return {
    platform: expectedPlatform,
    content,
    hashtags,
    charCount: content.length,
    withinLimit: content.length <= limit,
    ...(raw.notes ? { notes: raw.notes.toString() } : {}),
  };
}

export async function generateRewrites(
  args: GenerateArgs,
): Promise<RewriteResponse> {
  const { content, tone, platforms, audience, callToAction, images } = args;
  const hasImages = images.length > 0;
  const model = hasImages ? env.GROQ_VISION_MODEL : env.GROQ_TEXT_MODEL;

  const userText = buildUserPrompt({
    content,
    tone,
    platforms,
    ...(audience ? { audience } : {}),
    ...(callToAction ? { callToAction } : {}),
    hasImages,
  });

  const userContent: Groq.Chat.ChatCompletionContentPart[] = [
    { type: "text", text: userText },
    ...images.map<Groq.Chat.ChatCompletionContentPart>((img) => ({
      type: "image_url",
      image_url: { url: imageToDataUrl(img) },
    })),
  ];

  let completion: Groq.Chat.ChatCompletion;
  try {
    completion = await groq.chat.completions.create({
      model,
      temperature: env.GROQ_TEMPERATURE,
      max_tokens: env.GROQ_MAX_TOKENS,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown Groq API error";
    throw new ApiError(502, `Groq API error: ${message}`);
  }

  const text = completion.choices[0]?.message?.content;
  if (!text) {
    throw new ApiError(502, "Groq returned an empty response.");
  }

  const parsed = safeParseJson(text);
  if (!parsed.posts || !Array.isArray(parsed.posts)) {
    throw new ApiError(502, "Groq response was missing the 'posts' array.");
  }

  const posts: PlatformPost[] = platforms.map((platform) => {
    const match = parsed.posts.find(
      (p) => p.platform?.toLowerCase() === platform,
    );
    if (!match) {
      throw new ApiError(
        502,
        `Groq response was missing a post for "${platform}".`,
      );
    }
    return finalizePost(match, platform);
  });

  return {
    model,
    usedVision: hasImages,
    imagesProcessed: images.length,
    tone,
    posts,
  };
}
