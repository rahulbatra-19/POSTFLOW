# AIPost Backend

Node.js + TypeScript backend that takes raw, unpolished content (and optional images) and uses **Groq AI** to rewrite it into platform-tailored posts for **LinkedIn**, **Twitter/X**, and **Instagram**, with a configurable **tone** (marketing, professional, casual, inspirational, educational, humorous, storytelling).

## Stack

- **Express 4** + TypeScript (ESM, NodeNext)
- **groq-sdk** for chat + vision completions
- **Multer** for in-memory image uploads
- **Zod** for request validation
- **Helmet**, **CORS**, **Morgan** for hardening + logging

## Setup

```bash
cd backend
cp .env.example .env
# Set GROQ_API_KEY in .env
npm install
npm run dev
```

Server starts at `http://localhost:8787` by default.

## Endpoints

### `GET /api/health`

Quick liveness check; reports configured models.

### `GET /api/metadata`

Returns supported platforms, tones, and limits — useful for populating the frontend dropdowns.

```json
{
  "platforms": ["linkedin", "twitter", "instagram"],
  "tones": ["marketing", "professional", "casual", "inspirational", "educational", "humorous", "storytelling"],
  "limits": { "maxContentChars": 8000, "twitterMaxChars": 280 }
}
```

### `GET /api/integrations/status`

Reports whether external publishing (Ayrshare → LinkedIn) is wired up.

```json
{
  "ayrshare": { "configured": true },
  "linkedin": { "configured": true, "connected": true, "refreshRequired": false }
}
```

`connected` is `true` only when the Ayrshare account has LinkedIn linked (verified by calling Ayrshare's `/user`).

### `POST /api/post/linkedin`

Publishes a post to LinkedIn via Ayrshare. Accepts `multipart/form-data`:

| Field        | Type     | Required | Notes                                                   |
| ------------ | -------- | -------- | ------------------------------------------------------- |
| `content`    | string   | yes      | Post body, ≤3000 chars.                                 |
| `hashtags`   | string[] / csv | no | Appended to the body as `#tag1 #tag2`.                |
| `images`     | file[]   | no       | Up to `MAX_IMAGES`, uploaded via Ayrshare `uploadUrl`. |
| `visibility` | enum     | no       | `public` (default), `connections`, or `loggedin`.       |
| `altText`    | string[] / csv | no | Image alt text, in image order.                       |

Requires `AYRSHARE_API_KEY` to be set. Returns the Ayrshare post id, status, and (when present) `postUrl`.

### `POST /api/rewrite`

The main endpoint. Accepts **either** JSON **or** `multipart/form-data` (required when uploading images).

**Body / form fields:**

| Field          | Type                | Required | Notes                                                                 |
| -------------- | ------------------- | -------- | --------------------------------------------------------------------- |
| `content`      | string              | yes      | The user's raw message. 3–8000 chars.                                |
| `tone`         | string              | no       | One of the tones above. Default: `professional`.                     |
| `platforms`    | string[] or csv     | no       | Subset of `linkedin,twitter,instagram`. Default: all three.          |
| `audience`     | string              | no       | Free-text audience hint, e.g. `"early-stage founders"`.              |
| `callToAction` | string              | no       | Free-text desired CTA, e.g. `"book a demo"`.                         |
| `images`       | file[]              | no       | Up to `MAX_IMAGES` images (jpeg/png/webp/gif), each ≤ `MAX_IMAGE_SIZE_MB` MB. |

**Behavior:**

- If any images are uploaded, the request is routed to the **vision model** (`GROQ_VISION_MODEL`) so the model can use the images as context.
- Otherwise the **text model** (`GROQ_TEXT_MODEL`) is used.
- The model returns structured JSON; the server validates it, defensively trims Twitter to ≤280 chars, normalizes hashtags, and reports per-platform character counts.

**Response:**

```json
{
  "model": "llama-3.3-70b-versatile",
  "usedVision": false,
  "imagesProcessed": 0,
  "tone": "marketing",
  "posts": [
    {
      "platform": "linkedin",
      "content": "…",
      "hashtags": ["saas", "buildinpublic"],
      "charCount": 842,
      "withinLimit": true
    },
    {
      "platform": "twitter",
      "content": "…",
      "hashtags": [],
      "charCount": 198,
      "withinLimit": true
    },
    {
      "platform": "instagram",
      "content": "…",
      "hashtags": ["startuplife", "indiehacker", "…"],
      "charCount": 612,
      "withinLimit": true
    }
  ]
}
```

## Examples

### JSON request (no images)

```bash
curl -X POST http://localhost:8787/api/rewrite \
  -H 'Content-Type: application/json' \
  -d '{
    "content": "I just launched my first SaaS after 6 months of nights and weekends. It helps freelancers send invoices in one click.",
    "tone": "marketing",
    "platforms": ["linkedin", "twitter", "instagram"],
    "audience": "freelancers and indie founders",
    "callToAction": "try it free"
  }'
```

### Multipart request with images

```bash
curl -X POST http://localhost:8787/api/rewrite \
  -F 'content=Behind the scenes of our team offsite in Lisbon last week.' \
  -F 'tone=storytelling' \
  -F 'platforms=linkedin,instagram' \
  -F 'images=@./offsite-1.jpg' \
  -F 'images=@./offsite-2.png'
```

## Configuration

All config is in `.env` (see `.env.example`):

| Variable             | Default                                         | Purpose                                  |
| -------------------- | ----------------------------------------------- | ---------------------------------------- |
| `GROQ_API_KEY`       | —                                               | **Required.** From console.groq.com.     |
| `PORT`               | `8787`                                          | HTTP port                                |
| `NODE_ENV`           | `development`                                   |                                          |
| `CORS_ORIGIN`        | `http://localhost:5173`                         | Comma-separated origins, or `*` for any. |
| `GROQ_TEXT_MODEL`    | `llama-3.3-70b-versatile`                       | Used when no images.                     |
| `GROQ_VISION_MODEL`  | `meta-llama/llama-4-scout-17b-16e-instruct`     | Used when images are uploaded.           |
| `GROQ_TEMPERATURE`   | `0.7`                                           | 0 (deterministic) – 2.                   |
| `GROQ_MAX_TOKENS`    | `1024`                                          | Output cap.                              |
| `MAX_IMAGES`         | `4`                                             | Per request.                             |
| `MAX_IMAGE_SIZE_MB`  | `8`                                             | Per file.                                |
| `AYRSHARE_API_KEY`   | _(empty)_                                       | If set, enables `POST /api/post/linkedin` and the "Post to LinkedIn" button on the frontend. |
| `AYRSHARE_BASE_URL`  | `https://api.ayrshare.com/api`                  | Override only if Ayrshare changes hosts. |

## Project layout

```
backend/
├── src/
│   ├── index.ts                        # process bootstrap
│   ├── server.ts                       # express app factory
│   ├── config/env.ts                   # zod-validated env
│   ├── routes/
│   │   ├── health.routes.ts
│   │   └── rewrite.routes.ts
│   ├── controllers/rewrite.controller.ts
│   ├── services/groq.service.ts        # Groq calls + JSON parsing
│   ├── prompts/platformPrompts.ts      # platform + tone guidelines
│   ├── middleware/
│   │   ├── upload.ts                   # multer (memory) image upload
│   │   └── errorHandler.ts             # ApiError / Zod / Multer
│   ├── utils/ApiError.ts
│   └── types/index.ts
├── package.json
├── tsconfig.json
└── .env.example
```

## Wiring it to the frontend (`project/`)

The frontend's Vite dev server runs on port `5173` (default), which is already whitelisted in `CORS_ORIGIN`. From the React app you can call:

```ts
const fd = new FormData();
fd.append("content", input);
fd.append("tone", tone);
fd.append("platforms", "linkedin,twitter,instagram");
selectedFiles.forEach((f) => fd.append("images", f));

const res = await fetch("http://localhost:8787/api/rewrite", {
  method: "POST",
  body: fd,
});
const data = await res.json();
```

## Scripts

| Command           | Purpose                                |
| ----------------- | -------------------------------------- |
| `npm run dev`     | tsx watch — reloads on save            |
| `npm run build`   | compile TypeScript to `dist/`          |
| `npm start`       | run compiled server (`node dist/`)     |
| `npm run typecheck` | strict type-check, no emit           |
