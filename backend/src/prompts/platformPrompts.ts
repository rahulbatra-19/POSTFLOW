import type { Platform, Tone } from "../types/index.js";

export const PLATFORM_GUIDELINES: Record<Platform, string> = {
  linkedin: [
    "LinkedIn post requirements:",
    "- Audience: professionals, founders, recruiters, peers in the industry.",
    "- Length: 700-1800 characters is ideal. Hard cap ~3000.",
    "- Open with a strong hook in the first 1-2 lines (visible before 'see more').",
    "- Use short paragraphs (1-3 lines) and generous line breaks for readability.",
    "- Optionally use bullet/arrow markers (→, •) for lists.",
    "- End with a thoughtful question or CTA that invites comments.",
    "- Hashtags: 3-5 relevant, professional, no spam. Place at the end.",
    "- No clickbait, no excessive emojis, no all-caps shouting.",
  ].join("\n"),

  twitter: [
    "Twitter / X post requirements:",
    "- Hard limit: 280 characters total INCLUDING hashtags. Stay <= 270 to be safe.",
    "- Punchy, single-idea, scannable. No threads.",
    "- One strong hook; cut any filler words.",
    "- Hashtags: 0-2 maximum, only if they add reach. Often better with none.",
    "- Emojis: 0-1, only if they meaningfully add tone.",
  ].join("\n"),

  instagram: [
    "Instagram caption requirements:",
    "- Length: 150-1500 characters; first line is the hook.",
    "- Conversational, warm, slightly emoji-friendly (use sparingly, not in every line).",
    "- Use line breaks between thoughts for readability.",
    "- End with a soft CTA (save, share, comment).",
    "- Hashtags: 8-15 relevant ones, placed at the very end on their own line(s),",
    "  mixing broad + niche tags. No banned/spammy tags.",
  ].join("\n"),
};

export const TONE_GUIDELINES: Record<Tone, string> = {
  marketing:
    "Tone: marketing. Persuasive and benefit-led. Lead with the value to the reader, include a clear call-to-action, and use confident language. Avoid hype words like 'revolutionary' or 'game-changer'.",
  professional:
    "Tone: professional. Authoritative, clear, data- or insight-driven. Minimal or no emojis. Avoid slang.",
  casual:
    "Tone: casual. Friendly, conversational, like talking to a peer. Contractions are fine. Light humor allowed.",
  inspirational:
    "Tone: inspirational. Motivating and human. Lean on a small story or lesson. Avoid empty platitudes.",
  educational:
    "Tone: educational. Teach one concrete idea. Structure: hook → insight → example/steps → takeaway.",
  humorous:
    "Tone: humorous. Witty and self-aware. Keep the original meaning intact; humor should enhance, not replace, the message.",
  storytelling:
    "Tone: storytelling. Narrative arc with a small tension and resolution. First-person if natural. Concrete details over abstractions.",
};

export const SYSTEM_PROMPT = `You are an expert social media editor. You rewrite a user's raw idea into platform-tailored posts while preserving their original meaning, facts, and voice.

You MUST:
- Respect each platform's character limits, conventions, and audience.
- Apply the requested tone consistently.
- Never invent facts, numbers, names, products, or quotes that are not present in the user's content (or visible in provided images).
- Keep the user's first-person perspective if the input uses one.
- If images are provided, weave in a brief, accurate observation from them only when it adds value; never describe them in a clinical "the image shows..." way.
- Output ONLY a single valid JSON object that matches the schema given by the user. No prose, no markdown fences, no commentary.`;

interface BuildUserPromptArgs {
  content: string;
  tone: Tone;
  platforms: Platform[];
  audience?: string;
  callToAction?: string;
  hasImages: boolean;
}

export function buildUserPrompt(args: BuildUserPromptArgs): string {
  const { content, tone, platforms, audience, callToAction, hasImages } = args;

  const platformBlocks = platforms
    .map((p) => `### ${p.toUpperCase()}\n${PLATFORM_GUIDELINES[p]}`)
    .join("\n\n");

  const schemaExample = {
    posts: platforms.map((p) => ({
      platform: p,
      content: "string - the final post text, ready to publish",
      hashtags: ["string", "without #, lowercase"],
      notes: "optional short string with any caveat (e.g. 'trimmed to fit 280 chars')",
    })),
  };

  return [
    `User's raw content to transform:`,
    `"""`,
    content.trim(),
    `"""`,
    ``,
    audience ? `Target audience: ${audience}` : null,
    callToAction ? `Desired call-to-action: ${callToAction}` : null,
    hasImages
      ? `Images: the user attached one or more images. Look at them and incorporate accurate visual context where it adds value.`
      : null,
    ``,
    TONE_GUIDELINES[tone],
    ``,
    `Generate one post per platform listed below. Follow each platform's rules strictly.`,
    ``,
    platformBlocks,
    ``,
    `Return JSON ONLY in exactly this shape (do not add extra keys, do not wrap in markdown):`,
    JSON.stringify(schemaExample, null, 2),
    ``,
    `Rules for the JSON:`,
    `- "platform" must be exactly one of: ${platforms.join(", ")}.`,
    `- "content" must be the final, publish-ready post body. Do NOT include the hashtags inline at the end for LinkedIn/Instagram; put them in the "hashtags" array. For Twitter/X you may include up to 2 inline hashtags AND also list them in "hashtags".`,
    `- "hashtags" entries must NOT contain the # symbol and must be lowercase, no spaces.`,
    `- Twitter/X "content" length must be <= 270 characters.`,
    `- Output exactly ${platforms.length} item(s) in "posts", one per requested platform, in the same order.`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}
