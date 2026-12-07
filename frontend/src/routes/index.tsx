import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ClipboardCheck,
  History,
  Layers,
  LogIn,
  Play,
  ScanSearch,
  ShieldCheck,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";

import { Brand } from "@/components/layout/Logo";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { redirectIfSignedIn } from "@/features/auth/guard";
import { CircuitBackdrop } from "@/features/landing/CircuitBackdrop";
import { DefectGlyph } from "@/features/landing/DefectGlyph";
import { InspectionIllustration } from "@/features/landing/InspectionIllustration";
import { DEFECT_LABELS, VISUAL_ONLY_NOTE } from "@/lib/inspections/status";
import { DEFECT_CLASSES, type DefectClass } from "@/lib/inspections/types";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Visual Defect Analysis",
      "Upload a PCB board photograph, run KerasCV CPU defect localization, compare with an aligned reference, and review findings.",
    ),
  beforeLoad: redirectIfSignedIn,
  component: LandingPage,
});

const STEPS: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: "Upload board & reference",
    text: "Submit a 640 × 640 JPEG tested board image, an optional aligned reference image, and a batch identifier.",
    icon: UploadCloud,
  },
  {
    title: "Detect defects on CPU",
    text: "Django runs KerasCV YOLOv8 inference on the exact uploaded bytes and saves immutable predictions.",
    icon: Play,
  },
  {
    title: "Compare, review & report",
    text: "Inspect zoomed regions side by side, record confirm/reject/correct decisions, and print the inspection report.",
    icon: ClipboardCheck,
  },
];

const DEFECT_NOTES: Record<DefectClass, string> = {
  open: "A copper trace broken along its length.",
  short: "Unwanted copper bridging two traces that should stay isolated.",
  mousebite: "A bite-shaped notch along the edge of a copper trace.",
  spur: "A stray sliver of copper protruding from a trace.",
  copper: "Leftover isolated copper where the substrate should be clear.",
  "pin-hole": "A small void or hole inside a copper pad or trace.",
};

const FEATURES: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: "Paired zoom comparison",
    text: "Inspect the tested board crop next to the same coordinates on an aligned clean reference.",
    icon: Layers,
  },
  {
    title: "Synchronized selection",
    text: "Click any bounding box on the board or any row in the findings list to focus the evidence together.",
    icon: ScanSearch,
  },
  {
    title: "Immutable audit trail",
    text: "Confirm, reject, or correct predicted classes with comments while keeping the model prediction intact.",
    icon: ClipboardCheck,
  },
  {
    title: "History & printable reports",
    text: "Filter saved inspections by exact batch identifier, reopen records, and print inspection reports.",
    icon: History,
  },
];

function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      void navigate({ to: "/overview", replace: true });
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand className="min-w-0" />
          <nav aria-label="Account" className="flex shrink-0 items-center gap-2">
            <Link to="/login" className={buttonVariants({ size: "sm" })}>
              <LogIn aria-hidden="true" />
              Reviewer sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden border-b border-border">
          <CircuitBackdrop className="-z-10 opacity-35" />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-16">
            <div className="animate-reveal min-w-0">
              <p className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
                <ScanSearch className="size-3.5 text-primary" aria-hidden="true" />
                AI-Based Visual Inspection &amp; Defect Localization
              </p>
              <h1 className="mt-4 text-3xl leading-[1.12] font-semibold text-balance text-foreground sm:text-4xl lg:text-5xl">
                Localize visible PCB defects with{" "}
                <span className="text-primary">verified human review</span>
              </h1>
              <p className="mt-4 max-w-xl text-base text-muted-foreground">
                Upload a 640 × 640 JPEG bare board photograph, run KerasCV YOLOv8 detection on the
                Django CPU backend, inspect paired crops beside a clean reference, and record audit
                decisions.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/login" className={cn(buttonVariants({ size: "lg" }), "group")}>
                  Reviewer sign in
                  <ArrowRight
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
              <p className="mt-5 flex max-w-xl items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {VISUAL_ONLY_NOTE}
              </p>
            </div>

            <div className="min-w-0">
              <figure className="rounded-lg border border-border bg-card p-3 shadow-panel">
                <InspectionIllustration />
                <figcaption className="px-2 pt-2.5 pb-1 text-xs text-muted-foreground">
                  Illustrative schematic of defect overlays — not an actual model prediction.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="workflow-heading"
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              Inspection workflow
            </p>
            <h2
              id="workflow-heading"
              className="mt-1.5 text-2xl font-semibold text-foreground sm:text-3xl"
            >
              Three steps from board upload to printable report
            </h2>
          </div>
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ title, text, icon: Icon }, index) => (
              <li
                key={title}
                className="rounded-lg border border-border bg-card p-5 shadow-panel transition-colors duration-150 hover:border-primary/40"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Step {index + 1}
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-semibold text-foreground">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="defects-heading"
          className="border-y border-border bg-card py-12 lg:py-14"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                Trained classes
              </p>
              <h2
                id="defects-heading"
                className="mt-1.5 text-2xl font-semibold text-foreground sm:text-3xl"
              >
                Six bare-board PCB defect classes
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Every predicted defect uses both a high-contrast colour palette and explicit class
                text.
              </p>
            </div>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DEFECT_CLASSES.map((defectClass) => (
                <li
                  key={defectClass}
                  className="flex items-start gap-3.5 rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex shrink-0 items-center justify-center rounded-md border border-border bg-card p-1">
                    <DefectGlyph defectClass={defectClass} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {DEFECT_LABELS[defectClass]}
                      </h3>
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {defectClass}
                      </code>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {DEFECT_NOTES[defectClass]}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              Built for verification
            </p>
            <h2
              id="features-heading"
              className="mt-1.5 text-2xl font-semibold text-foreground sm:text-3xl"
            >
              Clear evidence for engineering and classroom demos
            </h2>
          </div>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ title, text, icon: Icon }) => (
              <li key={title} className="rounded-lg border border-border bg-card p-5 shadow-panel">
                <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-foreground">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 pb-12 sm:px-6 lg:pb-14">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 rounded-lg border border-border bg-viewer-surface px-6 py-8 text-viewer-foreground sm:flex-row sm:items-center sm:px-8">
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold sm:text-2xl">Ready to inspect a PCB?</h2>
              <p className="mt-1.5 text-sm text-viewer-foreground/80">
                Sign in with your Django reviewer credentials to run an inspection, compare
                reference crops, and export printable reports.
              </p>
            </div>
            <Link
              to="/login"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "group shrink-0 bg-card text-foreground hover:bg-card/90",
              )}
            >
              Reviewer sign in
              <ArrowRight
                className="transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Brand />
          <p>AI-Based Visual Inspection and Defect Localization for Printed Circuit Boards</p>
        </div>
      </footer>
    </div>
  );
}
