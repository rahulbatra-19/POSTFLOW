import { useCallback, useEffect, useState } from "react"
import {
  Settings,
  CircleCheck as CheckCircle2,
  CircleAlert as AlertCircle,
  ExternalLink,
  RefreshCw,
  TriangleAlert,
} from "lucide-react"
import { Button } from "@/components/ui/button"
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
  ApiError,
  getIntegrationsStatus,
  type IntegrationsStatus,
  type Platform,
} from "@/lib/api"

interface PlatformInfo {
  platform: Platform
  label: string
  description: string
}

const PLATFORM_INFO: PlatformInfo[] = [
  {
    platform: "linkedin",
    label: "LinkedIn",
    description:
      "Publish posts (with images) to your LinkedIn profile or company page.",
  },
  {
    platform: "twitter",
    label: "Twitter / X",
    description: "Publish tweets directly. Posting support coming soon.",
  },
  {
    platform: "instagram",
    label: "Instagram",
    description:
      "Publish captions + images to your Instagram business account. Posting support coming soon.",
  },
]

function IntegrationCard({
  info,
  status,
  ayrshareConfigured,
  dashboardUrl,
  onRefresh,
}: {
  info: PlatformInfo
  status: { connected: boolean; refreshRequired: boolean }
  ayrshareConfigured: boolean
  dashboardUrl: string
  onRefresh: () => void
}) {
  const handleOpenDashboard = () => {
    window.open(dashboardUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <Card className="flex flex-col gap-4 border-2">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{info.label}</CardTitle>
            <CardDescription className="mt-1">
              {info.description}
            </CardDescription>
          </div>
          {status.connected ? (
            <Badge variant="secondary" className="flex gap-1.5">
              <CheckCircle2 className="size-3.5 text-green-600" />
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="flex gap-1.5">
              <AlertCircle className="size-3.5" />
              Not connected
            </Badge>
          )}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        {!ayrshareConfigured ? (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Set <code className="font-mono">AYRSHARE_API_KEY</code> in{" "}
              <code className="font-mono">backend/.env</code> and restart the
              backend to enable connections.
            </span>
          </div>
        ) : (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            <AlertCircle className="size-3.5 shrink-0" />
            <span>
              {status.connected
                ? status.refreshRequired
                  ? "Connected — but the auth token expires soon. Re-authorise on the Ayrshare dashboard."
                  : "Account is connected via Ayrshare. You can publish from the Post Rewriter page."
                : "Click below to open the Ayrshare dashboard and link your account. Then come back and refresh."}
            </span>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleOpenDashboard}
            variant={status.connected ? "outline" : "default"}
            disabled={!ayrshareConfigured}
            className="flex-1"
          >
            {status.connected ? (
              <>
                <Settings className="size-4" />
                Manage on Ayrshare
              </>
            ) : (
              <>
                Connect to {info.label}
                <ExternalLink className="size-4" />
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            aria-label="Refresh status"
            disabled={!ayrshareConfigured}
          >
            <RefreshCw className="size-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function IntegrationsPage() {
  const [status, setStatus] = useState<IntegrationsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchStatus = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const data = await getIntegrationsStatus()
      setStatus(data)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not reach the backend. Is it running on port 8787?"
      setError(message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void fetchStatus(false)
  }, [fetchStatus])

  // Re-check status when the user comes back to this tab (after connecting on Ayrshare).
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") {
        void fetchStatus(true)
      }
    }
    document.addEventListener("visibilitychange", onFocus)
    return () => document.removeEventListener("visibilitychange", onFocus)
  }, [fetchStatus])

  const ayrshareConfigured = status?.ayrshare.configured ?? false
  const dashboardUrl =
    status?.ayrshare.dashboardUrl ?? "https://app.ayrshare.com/social-accounts"

  const connectedCount = status
    ? (Object.values(status.platforms) as { connected: boolean }[]).filter(
        (p) => p.connected,
      ).length
    : 0

  return (
    <div className="min-h-svh bg-gradient-to-br from-background via-background to-muted/20 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-primary/10 px-3 py-1">
            <Settings className="size-3.5 text-primary" />
            <span className="text-xs font-medium text-primary">
              Platform Connections
            </span>
          </div>
          <h1 className="scroll-m-20 text-3xl font-bold tracking-tight sm:text-4xl">
            Connect Your Social Media
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Connections are managed by{" "}
            <a
              href="https://www.ayrshare.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-2"
            >
              Ayrshare
            </a>
            . You have{" "}
            <span className="font-semibold text-foreground">
              {connectedCount} of {PLATFORM_INFO.length}
            </span>{" "}
            platforms connected.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Status Overview */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Connected Platforms",
              value: connectedCount,
              icon: CheckCircle2,
              color: "text-green-600",
            },
            {
              label: "Pending Setup",
              value: PLATFORM_INFO.length - connectedCount,
              icon: AlertCircle,
              color: "text-orange-600",
            },
            {
              label: "Ready to Publish",
              value: connectedCount > 0 ? "Yes" : "No",
              icon: Settings,
              color: "text-blue-600",
            },
          ].map(({ label, value, icon: Icon, color }, idx) => (
            <Card key={idx} className="border-2">
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-1 text-2xl font-bold">{value}</p>
                </div>
                <Icon className={`size-8 ${color} opacity-20`} />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Integration Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="scroll-m-20 text-xl font-semibold tracking-tight">
              Available Integrations
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchStatus(true)}
              disabled={loading || refreshing}
            >
              {refreshing ? (
                <>
                  <Spinner className="size-3.5" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="size-3.5" />
                  Refresh
                </>
              )}
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-xl border-2 border-dashed bg-muted/30 py-16">
              <Spinner className="size-5" />
              <span className="ml-2 text-sm text-muted-foreground">
                Checking connections...
              </span>
            </div>
          ) : (
            <div className="grid gap-4">
              {PLATFORM_INFO.map((info) => (
                <IntegrationCard
                  key={info.platform}
                  info={info}
                  status={
                    status?.platforms[info.platform] ?? {
                      connected: false,
                      refreshRequired: false,
                    }
                  }
                  ayrshareConfigured={ayrshareConfigured}
                  dashboardUrl={dashboardUrl}
                  onRefresh={() => void fetchStatus(true)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Info Section */}
        <Card className="mt-8 border-2 border-muted bg-muted/30">
          <CardHeader>
            <CardTitle className="text-base">How It Works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              1. <span className="font-semibold">Connect</span> a social account
              on the Ayrshare dashboard (opens in a new tab).
            </p>
            <p>
              2. Come back here and hit{" "}
              <span className="font-semibold">Refresh</span> — the status pulls
              from Ayrshare's <code className="font-mono">/user</code> endpoint.
            </p>
            <p>
              3. <span className="font-semibold">Publish</span> from the Post
              Rewriter once a platform shows as connected.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
