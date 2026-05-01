import "dotenv/config";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: ".env.example" });

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8787),

  GROQ_API_KEY: z.string().min(1, "GROQ_API_KEY is required"),

  GROQ_TEXT_MODEL: z.string().default("llama-3.3-70b-versatile"),
  GROQ_VISION_MODEL: z
    .string()
    .default("meta-llama/llama-4-scout-17b-16e-instruct"),

  GROQ_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.7),
  GROQ_MAX_TOKENS: z.coerce.number().int().positive().default(1024),

  CORS_ORIGIN: z.string().default("http://localhost:5173"),

  MAX_IMAGES: z.coerce.number().int().min(0).max(10).default(4),
  MAX_IMAGE_SIZE_MB: z.coerce.number().int().min(1).max(20).default(8),

  AYRSHARE_API_KEY: z.string().optional().default(""),
  AYRSHARE_BASE_URL: z
    .string()
    .url()
    .default("https://api.ayrshare.com/api"),

  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  CLOUDINARY_FOLDER: z.string().optional().default("aipost"),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const corsOrigins =
  env.CORS_ORIGIN === "*"
    ? true
    : env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean);

export const ayrshareEnabled = env.AYRSHARE_API_KEY.length > 0;

export const cloudinaryEnabled =
  env.CLOUDINARY_CLOUD_NAME.length > 0 &&
  env.CLOUDINARY_API_KEY.length > 0 &&
  env.CLOUDINARY_API_SECRET.length > 0;
