import { Link, useRouterState } from "@tanstack/react-router";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/AuthProvider";
import { cn } from "@/lib/utils";

import { Brand } from "./Logo";

type NavTarget = "/overview" | "/inspections/new" | "/inspections" | "/account";

const NAV_ITEMS: ReadonlyArray<{ to: NavTarget; label: string; icon: LucideIcon }> = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/inspections/new", label: "New Inspection", icon: ScanSearch },
  { to: "/inspections", label: "Inspection History", icon: ClipboardList },
  { to: "/account", label: "Account", icon: UserRound },
];

function activeTarget(pathname: string): NavTarget | null {
  if (pathname.startsWith("/overview")) return "/overview";
  if (pathname.startsWith("/inspections/new")) return "/inspections/new";
  if (pathname.startsWith("/inspections")) return "/inspections";
  if (pathname.startsWith("/account")) return "/account";
  return null;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { username, logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const active = activeTarget(pathname);

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="border-b border-sidebar-border px-4 py-3.5">
        <Brand />
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1 px-2.5 py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const isActive = active === to;
          return (
            <Link
              key={to}
              to={to}
              {...(onNavigate ? { onClick: onNavigate } : {})}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150",
                isActive
                  ? "border-primary/20 bg-sidebar-accent text-sidebar-accent-foreground"
                  : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <UserRound className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">Reviewer</p>
            <p className="truncate text-sm font-medium text-foreground">{username ?? "—"}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2.5 w-full"
          onClick={() => void logout()}
        >
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-panel"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 border-r border-sidebar-border bg-sidebar lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b border-border bg-card px-4 lg:hidden">
        <Brand className="min-w-0 [&_svg]:size-8" />
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button type="button" variant="outline" size="sm" aria-label="Open navigation menu">
              <Menu aria-hidden="true" />
              <span>Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-68 max-w-[85vw] p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Move between sections of PCB Inspector.
            </SheetDescription>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <div className="lg:pl-56">
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1400px] px-4 py-4 sm:px-5 lg:px-6 lg:py-5"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
