import { useState } from "react"
import { Settings, Zap, Sparkles, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { ModeToggle } from "@/components/mode-toggle"
import { RewriterPage } from "@/pages/rewriter"
import { IntegrationsPage } from "@/pages/integrations"
import { WorkflowsPage } from "@/pages/workflows"

type Page = "rewriter" | "integrations" | "workflows"

const NAV_ITEMS = [
  { id: "rewriter", label: "Post Rewriter", icon: Sparkles },
  { id: "integrations", label: "Integrations", icon: Settings },
  { id: "workflows", label: "Workflows", icon: Zap },
]

function Sidebar({ currentPage, onPageChange }: { currentPage: Page; onPageChange: (page: Page) => void }) {
  return (
    <div className="flex flex-col gap-6 py-6">
      <div className="px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">PostFlow</h1>
        </div>
      </div>
      <Separator />
      <nav className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onPageChange(id as Page)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              currentPage === id
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted"
            }`}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </nav>
      <Separator />
      <div className="px-2">
        <ModeToggle />
      </div>
    </div>
  )
}

export function App() {
  const [currentPage, setCurrentPage] = useState<Page>("rewriter")

  return (
    <div className="flex min-h-svh bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-56 border-r bg-card sm:flex flex-col">
        <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex items-center justify-between border-b bg-card px-4 py-3 sm:hidden">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <h1 className="font-bold">PostFlow</h1>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-48 p-0">
              <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
            </SheetContent>
          </Sheet>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {currentPage === "rewriter" && <RewriterPage />}
          {currentPage === "integrations" && <IntegrationsPage />}
          {currentPage === "workflows" && <WorkflowsPage />}
        </main>
      </div>
    </div>
  )
}

export default App
