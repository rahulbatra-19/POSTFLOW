import { useEffect, useRef, useState } from "react"
import {
  Sparkles,
  Copy,
  Check,
  ImagePlus,
  X,
  TriangleAlert,
  ExternalLink,
  CircleCheck as CheckCircle2,
} from "lucide-react"

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.95v5.66H9.36V9h3.41v1.56h.05c.48-.9 1.65-1.85 3.4-1.85 3.64 0 4.31 2.4 4.31 5.51v6.23ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
    </svg>
  )
}
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  rewritePost,
  postToLinkedIn,
  getIntegrationsStatus,
  TONES,
  TONE_LABELS,
  type IntegrationsStatus,
  type Platform,
  type PlatformPost,
  type RewriteResponse,
  type Tone,
  ApiError,
} from "@/lib/api"

const PLATFORM_CONFIG: Record<
  Platform,
  {
    label: string
    description: string
    color: string
    maxChars?: number
  }
> = {
  linkedin: {
    label: "LinkedIn",
    description: "Professional & storytelling",
    color: "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800",
  },
  twitter: {
    label: "Twitter / X",
    description: "Punchy & under 280 chars",
    color: "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800",
    maxChars: 280,
  },
  instagram: {
    label: "Instagram",
    description: "Casual with hashtags",
    color: "bg-pink-50 dark:bg-pink-950 border-pink-200 dark:border-pink-800",
  },
}

const MAX_IMAGES = 4
const MAX_IMAGE_MB = 8

interface SelectedImage {
  id: string
  file: File
  previewUrl: string
}

interface ResultBundle {
  response: RewriteResponse
  imageUrls: string[]
  imageNames: string[]
  imageFiles: File[]
}

type PublishState =
  | { state: "idle" }
  | { state: "publishing" }
  | { state: "success"; postUrl?: string }
  | { state: "error"; message: string }

function PostImageGallery({
  imageUrls,
  imageNames,
  platform,
}: {
  imageUrls: string[]
  imageNames: string[]
  platform: Platform
}) {
  if (imageUrls.length === 0) return null

  // Twitter caps at 4 images, Instagram main feed at 10, LinkedIn at 9.
  // We already cap inputs at MAX_IMAGES (4) so just respect platform max.
  const PLATFORM_IMAGE_LIMIT: Record<Platform, number> = {
    twitter: 4,
    instagram: 10,
    linkedin: 9,
  }
  const limit = PLATFORM_IMAGE_LIMIT[platform]
  const visible = imageUrls.slice(0, limit)
  const overflow = imageUrls.length - visible.length

  const gridClass =
    visible.length === 1
      ? "grid-cols-1"
      : visible.length === 2
        ? "grid-cols-2"
        : visible.length === 3
          ? "grid-cols-3"
          : "grid-cols-2"

  return (
    <div
      className={`mt-3 grid gap-1 overflow-hidden rounded-lg border ${gridClass}`}
    >
      {visible.map((url, idx) => (
        <div
          key={url}
          className="relative aspect-square overflow-hidden bg-muted"
        >
          <img
            src={url}
            alt={imageNames[idx] ?? `attachment ${idx + 1}`}
            className="size-full object-cover"
          />
          {idx === visible.length - 1 && overflow > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-base font-semibold text-white">
              +{overflow}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function LinkedInPublishBar({
  post,
  imageUrls,
  imageFiles,
  linkedInConnected,
  refreshRequired,
}: {
  post: PlatformPost
  imageUrls: string[]
  imageFiles: File[]
  linkedInConnected: boolean
  refreshRequired: boolean
}) {
  const [publish, setPublish] = useState<PublishState>({ state: "idle" })

  const handlePublish = async () => {
    setPublish({ state: "publishing" })
    try {
      // Prefer the Cloudinary URLs returned from /api/rewrite — that way we
      // don't re-upload the images. Fall back to raw files only if we don't
      // have URLs yet (e.g. Cloudinary wasn't configured at rewrite time).
      const result = await postToLinkedIn({
        content: post.content,
        hashtags: post.hashtags,
        ...(imageUrls.length
          ? { imageUrls }
          : imageFiles.length
            ? { images: imageFiles }
            : {}),
        visibility: "public",
      })
      setPublish({
        state: "success",
        ...(result.postUrl ? { postUrl: result.postUrl } : {}),
      })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to publish to LinkedIn."
      setPublish({ state: "error", message })
    }
  }

  if (!linkedInConnected) return null

  return (
    <div className="mt-4 rounded-lg border border-blue-300/60 bg-blue-100/40 p-3 dark:border-blue-800 dark:bg-blue-950/40">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <LinkedInIcon className="size-3.5 text-[#0A66C2]" />
          <span className="font-medium text-foreground">
            LinkedIn connected
          </span>
          {refreshRequired && (
            <span className="text-amber-600 dark:text-amber-400">
              · token refresh due soon
            </span>
          )}
        </div>
        {publish.state === "success" ? (
          <Badge variant="secondary" className="flex gap-1.5">
            <CheckCircle2 className="size-3.5 text-green-600" />
            Published
          </Badge>
        ) : (
          <Button
            size="sm"
            onClick={handlePublish}
            disabled={publish.state === "publishing"}
            className="bg-[#0A66C2] text-white hover:bg-[#0A66C2]/90"
          >
            {publish.state === "publishing" ? (
              <>
                <Spinner className="size-3.5" />
                Posting...
              </>
            ) : (
              <>
                <LinkedInIcon className="size-3.5" />
                Post to LinkedIn
              </>
            )}
          </Button>
        )}
      </div>

      {publish.state === "success" && publish.postUrl && (
        <a
          href={publish.postUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs text-blue-700 hover:underline dark:text-blue-300"
        >
          View post <ExternalLink className="size-3" />
        </a>
      )}

      {publish.state === "error" && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-destructive">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
          <span>{publish.message}</span>
        </p>
      )}
    </div>
  )
}

function PostCard({
  post,
  imageUrls,
  imageNames,
  imageFiles,
  cloudinaryUrls,
  integrations,
}: {
  post: PlatformPost
  imageUrls: string[]
  imageNames: string[]
  imageFiles: File[]
  cloudinaryUrls: string[]
  integrations: IntegrationsStatus | null
}) {
  const [copied, setCopied] = useState(false)
  const config = PLATFORM_CONFIG[post.platform]

  const fullText =
    post.hashtags.length > 0
      ? `${post.content}\n\n${post.hashtags.map((t) => `#${t}`).join(" ")}`
      : post.content

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const showLinkedInBar =
    post.platform === "linkedin" &&
    integrations?.platforms.linkedin.connected === true

  return (
    <Card className={`flex flex-col gap-0 border-2 ${config.color}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold">
              {config.label}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              {config.description}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleCopy}
            aria-label={`Copy ${config.label} post`}
          >
            {copied ? (
              <Check className="size-4 text-green-600" />
            ) : (
              <Copy className="size-4 text-muted-foreground" />
            )}
          </Button>
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="pt-4">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
          {post.content}
        </p>
        {post.hashtags.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-sm text-primary/80">
            {post.hashtags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </p>
        )}
        <PostImageGallery
          imageUrls={imageUrls}
          imageNames={imageNames}
          platform={post.platform}
        />
        <div className="mt-3 flex items-center justify-between">
          <p
            className={`text-xs font-medium ${
              post.withinLimit ? "text-muted-foreground" : "text-destructive"
            }`}
          >
            {post.charCount}
            {config.maxChars ? ` / ${config.maxChars}` : ""} chars
          </p>
          {post.notes && (
            <p className="text-xs text-muted-foreground italic">{post.notes}</p>
          )}
        </div>
        {showLinkedInBar && integrations && (
          <LinkedInPublishBar
            post={post}
            imageUrls={cloudinaryUrls}
            imageFiles={imageFiles}
            linkedInConnected={integrations.platforms.linkedin.connected}
            refreshRequired={integrations.platforms.linkedin.refreshRequired}
          />
        )}
      </CardContent>
    </Card>
  )
}

export function RewriterPage() {
  const [input, setInput] = useState("")
  const [tone, setTone] = useState<Tone>("professional")
  const [audience, setAudience] = useState("")
  const [callToAction, setCallToAction] = useState("")
  const [images, setImages] = useState<SelectedImage[]>([])
  const [result, setResult] = useState<ResultBundle | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [integrations, setIntegrations] = useState<IntegrationsStatus | null>(
    null,
  )
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    getIntegrationsStatus()
      .then((status) => {
        if (!cancelled) setIntegrations(status)
      })
      .catch(() => {
        if (!cancelled) setIntegrations(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (result) {
        result.imageUrls.forEach((url) => URL.revokeObjectURL(url))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAddImages = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const incoming: SelectedImage[] = []
    let rejected = 0
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) {
        rejected++
        return
      }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        rejected++
        return
      }
      incoming.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    })

    setImages((prev) => {
      const merged = [...prev, ...incoming]
      if (merged.length > MAX_IMAGES) {
        const dropped = merged.splice(MAX_IMAGES)
        dropped.forEach((img) => URL.revokeObjectURL(img.previewUrl))
        rejected += dropped.length
      }
      if (rejected > 0) {
        setError(
          `${rejected} file(s) skipped. Max ${MAX_IMAGES} images, ≤${MAX_IMAGE_MB} MB each.`,
        )
      }
      return merged
    })

    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleRemoveImage = (id: string) => {
    setImages((prev) => {
      const next = prev.filter((img) => {
        if (img.id === id) URL.revokeObjectURL(img.previewUrl)
        return img.id !== id
      })
      return next
    })
  }

  const handleGenerate = async () => {
    if (!input.trim()) return
    setLoading(true)
    setError(null)
    try {
      const filesAtRequest = images.map((i) => i.file)
      const data = await rewritePost({
        content: input,
        tone,
        platforms: ["linkedin", "twitter", "instagram"],
        audience: audience.trim() || undefined,
        callToAction: callToAction.trim() || undefined,
        images: filesAtRequest,
      })

      // Snapshot independent object URLs for the result so removing/clearing
      // the input images later doesn't invalidate the rendered preview.
      const snapshotUrls = filesAtRequest.map((f) => URL.createObjectURL(f))
      const snapshotNames = filesAtRequest.map((f) => f.name)

      setResult((prev) => {
        if (prev) prev.imageUrls.forEach((url) => URL.revokeObjectURL(url))
        return {
          response: data,
          imageUrls: snapshotUrls,
          imageNames: snapshotNames,
          imageFiles: filesAtRequest,
        }
      })
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Something went wrong. Is the backend running on port 8787?"
      setError(message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setInput("")
    if (result) {
      result.imageUrls.forEach((url) => URL.revokeObjectURL(url))
    }
    setResult(null)
    setError(null)
    setAudience("")
    setCallToAction("")
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl))
    setImages([])
  }

  return (
    <div className="min-h-svh bg-gradient-to-br from-background via-background to-muted/20 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-primary/10 px-3 py-1">
            <Sparkles className="size-3.5 text-primary" />
            <span className="text-xs font-medium text-primary">
              AI-Powered Posts
            </span>
          </div>
          <h1 className="scroll-m-20 text-3xl font-bold tracking-tight sm:text-4xl">
            Transform Your Message
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Write once, publish everywhere. We handle the formatting and tone
            for each platform.
          </p>
        </div>

        {/* Input Section */}
        <Card className="mb-8 border-2">
          <CardHeader>
            <CardTitle className="text-lg">Your Core Message</CardTitle>
            <CardDescription>
              Share your idea, announcement, or thought. We'll customize it for
              each social platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="e.g. I just launched my first SaaS product after 6 months of building nights and weekends..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={5}
              className="resize-none text-base"
            />

            {/* Tone + audience + CTA */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="tone"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Tone / Impact
                </label>
                <select
                  id="tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as Tone)}
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                >
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {TONE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="audience"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Audience (optional)
                </label>
                <input
                  id="audience"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g. early-stage founders"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="cta"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Call-to-action (optional)
                </label>
                <input
                  id="cta"
                  value={callToAction}
                  onChange={(e) => setCallToAction(e.target.value)}
                  placeholder="e.g. try it free"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Image attachments */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">
                  Images (optional, up to {MAX_IMAGES})
                </label>
                <span className="text-xs text-muted-foreground">
                  {images.length}/{MAX_IMAGES}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative size-20 overflow-hidden rounded-lg border bg-muted"
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.file.name}
                      className="size-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(img.id)}
                      aria-label={`Remove ${img.file.name}`}
                      className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
                {images.length < MAX_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <ImagePlus className="size-5" />
                    <span className="text-[10px]">Add</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  hidden
                  onChange={(e) => handleAddImages(e.target.files)}
                />
              </div>
            </div>

            {/* Error banner */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {input.length > 0
                  ? `${input.length} characters`
                  : "Start typing your message"}
              </p>
              <div className="flex gap-2">
                {(input || result || images.length > 0) && (
                  <Button variant="outline" size="sm" onClick={handleClear}>
                    Clear
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={handleGenerate}
                  disabled={!input.trim() || loading}
                >
                  {loading ? (
                    <>
                      <Spinner className="size-3.5" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-3.5" />
                      Generate Posts
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="scroll-m-20 text-2xl font-bold tracking-tight">
                  Your Posts
                </h2>
                <p className="text-xs text-muted-foreground">
                  {TONE_LABELS[result.response.tone]} tone · model{" "}
                  <span className="font-mono">{result.response.model}</span>
                  {result.response.usedVision &&
                    ` · ${result.response.imagesProcessed} image${
                      result.response.imagesProcessed === 1 ? "" : "s"
                    }`}
                </p>
              </div>
              <Badge>Ready to publish</Badge>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {result.response.posts.map((post) => (
                <PostCard
                  key={post.platform}
                  post={post}
                  imageUrls={result.imageUrls}
                  imageNames={result.imageNames}
                  imageFiles={result.imageFiles}
                  cloudinaryUrls={result.response.images.map((i) => i.url)}
                  integrations={integrations}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!result && !loading && input.trim() === "" && (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/30 py-16 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-primary/10">
              <Sparkles className="size-6 text-primary" />
            </div>
            <h3 className="text-base font-semibold">
              Start creating multi-platform posts
            </h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Write your message above, pick a tone, optionally attach images,
              then hit "Generate Posts" to see it adapted for LinkedIn, Twitter,
              and Instagram.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
