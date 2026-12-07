import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  History,
  Plus,
  RefreshCw,
  Upload,
  WifiOff,
} from "lucide-react";

import { ErrorNotice } from "@/components/common/ErrorNotice";
import { Spinner, ToneBadge } from "@/components/common/Indeterminate";
import { Panel, PanelHeader } from "@/components/common/Panel";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/AuthProvider";
import { InspectionTable, InspectionTableSkeleton } from "@/features/inspections/InspectionTable";
import { getHealth, listInspections } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/inspections/query-keys";
import { DETECTOR_LABELS, VISUAL_ONLY_NOTE } from "@/lib/inspections/status";
import type { DetectorId } from "@/lib/inspections/types";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/overview")({
  head: () =>
    pageHead(
      "Overview",
      "Backend connectivity, KerasCV and Ultralytics detector availability, and recent PCB inspections.",
    ),
  component: OverviewPage,
});

function DetectorReadinessTile({ detector }: { detector: DetectorId }) {
  const query = useQuery({
    queryKey: queryKeys.health(detector),
    queryFn: ({ signal }) => getHealth(detector, signal),
    staleTime: 0,
  });

  const info = query.data?.detector;
  const settings = info?.model?.settings;

  return (
    <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground">{DETECTOR_LABELS[detector]}</span>
        {query.isPending ? (
          <ToneBadge tone="neutral">
            <Spinner />
            Checking
          </ToneBadge>
        ) : query.isError ? (
          <ToneBadge tone="danger">
            <WifiOff aria-hidden="true" />
            Unreachable
          </ToneBadge>
        ) : info?.available ? (
          <ToneBadge tone="success">
            <CheckCircle2 aria-hidden="true" />
            Ready ({info.state})
          </ToneBadge>
        ) : (
          <ToneBadge tone="warning">
            <AlertCircle aria-hidden="true" />
            Unavailable
          </ToneBadge>
        )}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {query.isPending
          ? `Checking ${DETECTOR_LABELS[detector]} availability…`
          : query.isError
            ? "Could not query detector runtime status."
            : info?.available
              ? `${info.model?.filename ?? "Checkpoint loaded"}${
                  settings
                    ? ` · imgsz ${settings.imgsz ?? "—"} · conf ${settings.conf ?? "—"} · IoU ${settings.iou ?? "—"}`
                    : ""
                }`
              : (info?.message ?? "Model checkpoint unavailable.")}
      </p>
    </div>
  );
}

function OverviewPage() {
  const { username } = useAuth();

  const kerasHealth = useQuery({
    queryKey: queryKeys.health("keras"),
    queryFn: ({ signal }) => getHealth("keras", signal),
    staleTime: 0,
  });

  const ultraHealth = useQuery({
    queryKey: queryKeys.health("ultralytics"),
    queryFn: ({ signal }) => getHealth("ultralytics", signal),
    staleTime: 0,
  });

  const allQuery = useQuery({
    queryKey: queryKeys.inspectionList({}),
    queryFn: ({ signal }) => listInspections({}, signal),
  });

  const recent = allQuery.data?.results.slice(0, 5) ?? [];
  const backendReachable = kerasHealth.data?.backend === "ok" || ultraHealth.data?.backend === "ok";
  const checkingAny = kerasHealth.isFetching || ultraHealth.isFetching;
  const bothError = kerasHealth.isError && ultraHealth.isError;

  const refreshHealth = () => {
    void kerasHealth.refetch();
    void ultraHealth.refetch();
  };

  return (
    <>
      <PageHeader
        title={username ? `Overview — ${username}` : "Overview"}
        description="Inspect a 640 × 640 bare PCB photograph on CPU, compare with a clean reference, and record reviewer decisions."
        actions={
          <>
            <Link to="/inspections" className={buttonVariants({ variant: "ghost" })}>
              <History aria-hidden="true" />
              History
            </Link>
            <Link to="/inspections/new" className={buttonVariants()}>
              <Plus aria-hidden="true" />
              New inspection
            </Link>
          </>
        }
      />

      <div className="space-y-4">
        <section
          aria-label="System connectivity and database summary"
          className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(240px,0.75fr)]"
        >
          <Panel className="overflow-hidden">
            <PanelHeader
              title="Backend & detector readiness"
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  {kerasHealth.isPending && ultraHealth.isPending ? (
                    <ToneBadge tone="neutral">
                      <Spinner />
                      Checking backend
                    </ToneBadge>
                  ) : bothError ? (
                    <ToneBadge tone="danger">
                      <WifiOff aria-hidden="true" />
                      Backend unreachable
                    </ToneBadge>
                  ) : backendReachable ? (
                    <ToneBadge tone="success">
                      <CheckCircle2 aria-hidden="true" />
                      Django API reachable
                    </ToneBadge>
                  ) : (
                    <ToneBadge tone="warning">
                      <AlertCircle aria-hidden="true" />
                      Status unknown
                    </ToneBadge>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={refreshHealth}
                    disabled={checkingAny}
                  >
                    <RefreshCw
                      className={checkingAny ? "animate-spin" : undefined}
                      aria-hidden="true"
                    />
                    Recheck
                  </Button>
                </div>
              }
            />
            <div className="p-4">
              {bothError ? (
                <ErrorNotice
                  error={kerasHealth.error ?? ultraHealth.error}
                  onRetry={refreshHealth}
                  retrying={checkingAny}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetectorReadinessTile detector="keras" />
                  <DetectorReadinessTile detector="ultralytics" />
                </div>
              )}
            </div>
          </Panel>

          <Panel className="flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Saved inspections
                </span>
                <Database className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="mt-2 flex h-9 items-center">
                {allQuery.isPending ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
                    {allQuery.isError || allQuery.data === undefined ? (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Unavailable</span>
                      </>
                    ) : (
                      allQuery.data.count
                    )}
                  </p>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Total records in the shared Django SQLite database.
              </p>
            </div>
            <div className="mt-4 border-t border-border pt-3">
              <Link to="/inspections/new" className={buttonVariants({ className: "w-full" })}>
                <Upload aria-hidden="true" />
                New inspection
              </Link>
            </div>
          </Panel>
        </section>

        <Panel className="overflow-hidden">
          <PanelHeader
            title="Recent inspections"
            description="Newest inspections stored by Django."
            actions={
              <Link to="/inspections" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                All history
                <ArrowRight aria-hidden="true" />
              </Link>
            }
          />
          {allQuery.isPending ? (
            <InspectionTableSkeleton rows={3} />
          ) : allQuery.isError ? (
            <div className="p-4">
              <ErrorNotice
                error={allQuery.error}
                title="Unable to load inspections"
                onRetry={() => void allQuery.refetch()}
                retrying={allQuery.isFetching}
              />
            </div>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <ClipboardList className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-foreground">No inspections yet</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Upload a 640 × 640 JPEG bare PCB image to run KerasCV CPU detection and verify your
                first board.
              </p>
              <Link to="/inspections/new" className={buttonVariants({ className: "mt-4" })}>
                <Upload aria-hidden="true" />
                Upload your first board
              </Link>
            </div>
          ) : (
            <InspectionTable inspections={recent} />
          )}
        </Panel>

        <p className="text-xs text-muted-foreground">{VISUAL_ONLY_NOTE}</p>
      </div>
    </>
  );
}
