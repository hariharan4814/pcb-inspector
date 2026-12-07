import { Link } from "@tanstack/react-router";
import { ArrowLeft, ClipboardCheck, Play, UploadCloud } from "lucide-react";
import type { ReactNode } from "react";

import boardCloseup from "@/assets/inspection-board-closeup.webp";
import { Panel } from "@/components/common/Panel";
import { Brand } from "@/components/layout/Logo";
import { CircuitBackdrop } from "@/features/landing/CircuitBackdrop";
import { VISUAL_ONLY_NOTE } from "@/lib/inspections/status";

const POINTS = [
  {
    icon: UploadCloud,
    text: "Upload a 640 × 640 JPEG tested board and optional aligned reference",
  },
  { icon: Play, text: "Run KerasCV YOLOv8 defect detection on the Django CPU backend" },
  {
    icon: ClipboardCheck,
    text: "Inspect zoomed regions side by side and record reviewer decisions",
  },
] as const;

/** Shared frame for reviewer sign-in: focused form on the left, board overview on the right. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)]">
      <main className="relative isolate flex items-center justify-center overflow-hidden px-4 py-10">
        <CircuitBackdrop className="-z-10 opacity-35" />
        <div className="animate-reveal w-full max-w-md">
          <div className="mb-6 flex items-center justify-between gap-3">
            <Link to="/" aria-label="PCB Inspector home" className="rounded-lg">
              <Brand />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Home
            </Link>
          </div>
          <Panel className="p-6 shadow-panel sm:p-7">
            <h1 className="text-xl font-semibold text-foreground">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            <div className="mt-5">{children}</div>
          </Panel>
          {footer ? (
            <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>
          ) : null}
        </div>
      </main>

      <aside className="relative isolate hidden overflow-hidden border-l border-border bg-viewer-surface lg:block">
        <img
          src={boardCloseup}
          alt=""
          width={1086}
          height={1448}
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover opacity-55"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-viewer-surface via-viewer-surface/75 to-viewer-surface/35" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-12">
          <p className="font-display text-2xl leading-tight font-semibold text-balance text-viewer-foreground xl:text-3xl">
            Visual PCB defect inspection and audit trail
          </p>
          <ul className="mt-6 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-viewer-foreground/90">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-viewer-foreground/20 bg-viewer-foreground/10">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="pt-1">{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-md text-xs text-viewer-foreground/65">{VISUAL_ONLY_NOTE}</p>
        </div>
      </aside>
    </div>
  );
}
