import { useState } from "react"
import { Zap, Plus, CreditCard as Edit2, Trash2, Play, Pause, Clock, CircleCheck as CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

interface Workflow {
  id: string
  name: string
  description: string
  platforms: string[]
  schedule: "immediate" | "daily" | "weekly" | "custom"
  isActive: boolean
  createdAt: Date
}

const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: "1",
    name: "Daily Product Updates",
    description: "Post daily updates about new features to LinkedIn and Twitter",
    platforms: ["linkedin", "twitter"],
    schedule: "daily",
    isActive: true,
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  },
  {
    id: "2",
    name: "Weekly Roundup",
    description: "Share weekly blog posts and insights across all platforms",
    platforms: ["linkedin", "twitter", "instagram"],
    schedule: "weekly",
    isActive: true,
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
  },
]

function WorkflowCard({
  workflow,
  onEdit,
  onDelete,
  onToggle,
}: {
  workflow: Workflow
  onEdit: (workflow: Workflow) => void
  onDelete: (id: string) => void
  onToggle: (id: string) => void
}) {
  return (
    <Card className="flex flex-col gap-4 border-2">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-lg">{workflow.name}</CardTitle>
            <CardDescription className="mt-1">{workflow.description}</CardDescription>
          </div>
          <Badge variant={workflow.isActive ? "default" : "secondary"}>
            {workflow.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Platforms</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {workflow.platforms.map((p) => (
                <Badge key={p} variant="outline" className="capitalize">
                  {p}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Schedule</p>
            <p className="mt-1 text-sm font-medium capitalize">{workflow.schedule}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Created</p>
            <p className="mt-1 text-sm font-medium">{workflow.createdAt.toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onToggle(workflow.id)}
            className="flex-1"
          >
            {workflow.isActive ? (
              <>
                <Pause className="size-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="size-3.5" />
                Resume
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={() => onEdit(workflow)}>
            <Edit2 className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDelete(workflow.id)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function WorkflowForm({
  workflow,
  onSave,
  onCancel,
}: {
  workflow?: Workflow
  onSave: (workflow: Workflow) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(workflow?.name || "")
  const [description, setDescription] = useState(workflow?.description || "")
  const [platforms, setPlatforms] = useState<string[]>(workflow?.platforms || [])
  const [schedule, setSchedule] = useState<"immediate" | "daily" | "weekly" | "custom">(
    workflow?.schedule || "immediate"
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      id: workflow?.id || Date.now().toString(),
      name,
      description,
      platforms,
      schedule,
      isActive: workflow?.isActive ?? true,
      createdAt: workflow?.createdAt || new Date(),
    })
  }

  const togglePlatform = (platform: string) => {
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm font-medium">Workflow Name</label>
        <Input
          placeholder="e.g. Daily Product Updates"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1"
        />
      </div>
      <div>
        <label className="text-sm font-medium">Description</label>
        <Textarea
          placeholder="What is this workflow for?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1"
          rows={3}
        />
      </div>
      <div>
        <label className="text-sm font-medium">Target Platforms</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {["linkedin", "twitter", "instagram"].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePlatform(p)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                platforms.includes(p)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Schedule</label>
        <select
          value={schedule}
          onChange={(e) => setSchedule(e.target.value as any)}
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
        >
          <option value="immediate">Immediate</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="custom">Custom</option>
        </select>
      </div>
      <div className="flex gap-2 pt-4">
        <Button type="submit" className="flex-1">
          {workflow ? "Update Workflow" : "Create Workflow"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

export function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>(INITIAL_WORKFLOWS)
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | undefined>()
  const [isOpen, setIsOpen] = useState(false)

  const handleSave = (workflow: Workflow) => {
    if (editingWorkflow) {
      setWorkflows((prev) => prev.map((w) => (w.id === workflow.id ? workflow : w)))
    } else {
      setWorkflows((prev) => [workflow, ...prev])
    }
    setEditingWorkflow(undefined)
    setIsOpen(false)
  }

  const handleDelete = (id: string) => {
    setWorkflows((prev) => prev.filter((w) => w.id !== id))
  }

  const handleToggle = (id: string) => {
    setWorkflows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isActive: !w.isActive } : w))
    )
  }

  const openNew = () => {
    setEditingWorkflow(undefined)
    setIsOpen(true)
  }

  const openEdit = (workflow: Workflow) => {
    setEditingWorkflow(workflow)
    setIsOpen(true)
  }

  const activeCount = workflows.filter((w) => w.isActive).length

  return (
    <div className="min-h-svh bg-gradient-to-br from-background via-background to-muted/20 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-primary/10 px-3 py-1">
            <Zap className="size-3.5 text-primary" />
            <span className="text-xs font-medium text-primary">Automation</span>
          </div>
          <h1 className="scroll-m-20 text-3xl font-bold tracking-tight sm:text-4xl">
            Workflow Manager
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Create automated workflows to publish your posts across multiple platforms on a schedule.
          </p>
        </div>

        {/* Stats */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total Workflows",
              value: workflows.length,
              icon: Zap,
              color: "text-blue-600",
            },
            {
              label: "Active Workflows",
              value: activeCount,
              icon: CheckCircle2,
              color: "text-green-600",
            },
            {
              label: "Total Posts Generated",
              value: "0",
              icon: Clock,
              color: "text-orange-600",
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

        {/* New Workflow Dialog */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="scroll-m-20 text-xl font-semibold tracking-tight">Your Workflows</h2>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNew}>
                <Plus className="size-4" />
                New Workflow
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingWorkflow ? "Edit Workflow" : "Create New Workflow"}
                </DialogTitle>
              </DialogHeader>
              <WorkflowForm
                workflow={editingWorkflow}
                onSave={handleSave}
                onCancel={() => {
                  setEditingWorkflow(undefined)
                  setIsOpen(false)
                }}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Workflows List */}
        {workflows.length > 0 ? (
          <div className="space-y-4">
            {workflows.map((workflow) => (
              <WorkflowCard
                key={workflow.id}
                workflow={workflow}
                onEdit={openEdit}
                onDelete={handleDelete}
                onToggle={handleToggle}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/30 py-16 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-primary/10">
              <Zap className="size-6 text-primary" />
            </div>
            <h3 className="text-base font-semibold">No workflows yet</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Create your first automation workflow to schedule posts across multiple platforms.
            </p>
            <Button onClick={openNew} className="mt-4">
              <Plus className="size-4" />
              Create Workflow
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
