import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, RefreshCw, ScanSearch } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { CopyButton } from "@/components/common/CopyButton";
import { ErrorNotice } from "@/components/common/ErrorNotice";
import { IndeterminateBar, Spinner, ToneBadge } from "@/components/common/Indeterminate";
import { Notice } from "@/components/common/Notice";
import { Panel, PanelHeader } from "@/components/common/Panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getInspectionReportUrl } from "@/lib/api/config";
import { getInspection } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { formatDateTime, formatDimensions, formatDurationSeconds } from "@/lib/inspections/format";
import { queryKeys } from "@/lib/inspections/query-keys";
import {
  MODEL_UNAVAILABLE_CODE,
  MODEL_UNAVAILABLE_MESSAGE,
  ZERO_DETECTION_MESSAGE,
  detectorLabel,
} from "@/lib/inspections/status";
import type { Detection, Inspection } from "@/lib/inspections/types";

import { StatusBadge } from "./badges";
import {
  DetectionList,
  NO_DETECTION_FILTERS,
  filterDetections,
  type DetectionFilters,
} from "./DetectionList";
import { DetectionZoomReview } from "./DetectionZoomReview";
import { ImageViewer } from "./ImageViewer";

export const POLL_INTERVAL_MS = 3000;

interface InspectionDetailViewProps {
  inspectionId: string;
  headerActions?: ReactNode;
  pollIntervalMs?: number;
}

function MetaCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-xs font-medium text-foreground">{children}</dd>
    </div>
  );
}

export function InspectionDetailView({
  inspectionId,
  headerActions,
  pollIntervalMs = POLL_INTERVAL_MS,
}: InspectionDetailViewProps) {
  const queryClient = useQueryClient();
  const detailKey = queryKeys.inspectionDetail(inspectionId);
  const [filters, setFilters] = useState<DetectionFilters>(NO_DETECTION_FILTERS);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (selectedId === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setSelectedId(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedId]);

  const query = useQuery({
    queryKey: detailKey,
    queryFn: ({ signal }) => getInspection(inspectionId, signal),
    refetchInterval: (state) =>
      state.state.data?.status === "processing" ? pollIntervalMs : false,
  });
  const inspection = query.data;

  const visibleDetections = useMemo(
    () => filterDetections(inspection?.detections ?? [], filters),
    [inspection?.detections, filters],
  );

  const selectedDetection = useMemo(
    () => inspection?.detections.find((d) => d.id === selectedId) ?? null,
    [inspection?.detections, selectedId],
  );

  const pendingCount = useMemo(
    () => inspection?.detections.filter((d) => d.review_status === "pending").length ?? 0,
    [inspection?.detections],
  );

  const handleReviewed = (updated: Detection) => {
    queryClient.setQueryData<Inspection>(detailKey, (current) =>
      current
        ? {
            ...current,
            detections: current.detections.map((item) => (item.id === updated.id ? updated : item)),
          }
        : current,
    );
  };

  const reportHref = inspection ? getInspectionReportUrl(inspection.id) : null;

  const header = (
    <header className="mb-4 flex flex-col gap-3 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
            Inspection #{inspection ? inspection.id : inspectionId}
          </h1>
          {inspection?.batch_id ? (
            <ToneBadge tone="neutral">Batch: {inspection.batch_id}</ToneBadge>
          ) : null}
          {inspection ? <StatusBadge status={inspection.status} /> : null}
          {inspection ? (
            <ToneBadge tone="info">{detectorLabel(inspection.detector_name)}</ToneBadge>
          ) : null}
          {inspection && inspection.status === "completed" ? (
            <ToneBadge tone={pendingCount > 0 ? "warning" : "neutral"}>
              {inspection.detections.length}{" "}
              {inspection.detections.length === 1 ? "finding" : "findings"}
              {pendingCount > 0
                ? ` · ${pendingCount} ${pendingCount === 1 ? "needs" : "need"} review`
                : ""}
            </ToneBadge>
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {inspection ? (
            <>
              <span>Created {formatDateTime(inspection.created_at)}</span>
              <span>· {formatDimensions(inspection.width, inspection.height)}</span>
              {inspection.model_info.inference_seconds !== undefined ? (
                <span>
                  · Inference {formatDurationSeconds(inspection.model_info.inference_seconds)}
                </span>
              ) : null}
            </>
          ) : query.isPending ? (
            <Skeleton className="h-4 w-48" />
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {reportHref ? (
          <a
            href={reportHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <FileText aria-hidden="true" />
            Open report
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        ) : null}
        {headerActions}
      </div>
    </header>
  );

  if (!inspection) {
    return (
      <>
        {header}
        {query.isPending ? (
          <Panel className="space-y-4 p-5" aria-busy="true">
            <span className="sr-only" role="status">
              Loading inspection
            </span>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-72 w-full" />
          </Panel>
        ) : (
          <ErrorNotice
            error={query.error}
            title={
              query.error instanceof ApiError && query.error.status === 404
                ? "Inspection not found"
                : "Unable to load this inspection"
            }
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        )}
      </>
    );
  }

  const modelUnavailable = inspection.error_code === MODEL_UNAVAILABLE_CODE;
  const settings = inspection.model_info.settings;

  return (
    <>
      {header}

      <div className="space-y-4">
        {inspection.status === "processing" ? (
          <Panel className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Spinner className="text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Inspection in progress</h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void query.refetch()}
                disabled={query.isFetching}
              >
                <RefreshCw
                  className={query.isFetching ? "animate-spin" : undefined}
                  aria-hidden="true"
                />
                Refresh status
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground" role="status">
              This inspection is currently marked as processing. Checking for completion…
            </p>
            <IndeterminateBar label="Inspection in progress" className="mt-3" />
          </Panel>
        ) : null}

        {inspection.status === "failed" ? (
          <Panel className="space-y-3 p-4">
            <Notice tone="danger" title="Inspection failed">
              <p>
                {inspection.error_message ||
                  "The backend did not complete inference for this board."}
              </p>
              {inspection.error_code ? (
                <p className="text-xs text-muted-foreground">Error code: {inspection.error_code}</p>
              ) : null}
            </Notice>
            {modelUnavailable ? (
              <Notice tone="info" live={false}>
                <p className="text-xs">{MODEL_UNAVAILABLE_MESSAGE}</p>
              </Notice>
            ) : null}
          </Panel>
        ) : null}

        {inspection.status === "completed" && inspection.detections.length === 0 ? (
          <Notice tone="info" title={ZERO_DETECTION_MESSAGE}>
            <p className="text-xs">
              Completed cleanly with zero detections above threshold. The board image remains stored
              for verification.
            </p>
          </Notice>
        ) : null}

        {/*
         * Mobile order: Board -> Selected Finding Evidence -> Findings List -> Provenance.
         * Desktop split: Left (Board + Provenance), Right (Findings List + Selected Finding Evidence).
         */}
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(390px,460px)] lg:items-start">
          {/* Left column on desktop */}
          <div className="contents lg:flex lg:flex-col lg:gap-4">
            <Panel className="order-1 overflow-hidden">
              <ImageViewer
                inspection={inspection}
                detections={visibleDetections}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </Panel>

            <Panel className="order-4 p-4">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Inspection provenance
              </h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                <MetaCell label="Detector">{detectorLabel(inspection.detector_name)}</MetaCell>
                <MetaCell label="Model file">
                  {inspection.model_info.filename ? (
                    <span className="truncate font-mono">{inspection.model_info.filename}</span>
                  ) : (
                    "—"
                  )}
                </MetaCell>
                <MetaCell label="Model settings">
                  {settings
                    ? `imgsz ${settings.imgsz ?? "—"} · conf ${settings.conf ?? "—"} · IoU ${settings.iou ?? "—"}`
                    : "—"}
                </MetaCell>
                <MetaCell label="Reference image">
                  {inspection.reference_display_image_url
                    ? "Aligned reference attached"
                    : "Not supplied"}
                </MetaCell>
                <MetaCell label="Input SHA-256">
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="min-w-0 truncate font-mono" title={inspection.image_sha256}>
                      {inspection.image_sha256}
                    </span>
                    <CopyButton value={inspection.image_sha256} label="Copy input SHA-256" />
                  </span>
                </MetaCell>
                <MetaCell label="Model SHA-256">
                  {inspection.model_info.sha256 ? (
                    <span className="flex min-w-0 items-center gap-1">
                      <span
                        className="min-w-0 truncate font-mono"
                        title={inspection.model_info.sha256}
                      >
                        {inspection.model_info.sha256}
                      </span>
                      <CopyButton value={inspection.model_info.sha256} label="Copy model SHA-256" />
                    </span>
                  ) : (
                    "—"
                  )}
                </MetaCell>
              </dl>
            </Panel>
          </div>

          {/* Right column on desktop */}
          <div className="contents lg:flex lg:flex-col lg:gap-4">
            {inspection.status === "completed" && inspection.detections.length > 0 ? (
              <Panel className="order-3 overflow-hidden lg:order-none">
                <PanelHeader
                  title={`Findings (${inspection.detections.length})`}
                  description="Click any row or box on the board to compare crops and record a decision."
                />
                <DetectionList
                  inspectionId={inspection.id}
                  detections={inspection.detections}
                  visible={visibleDetections}
                  filters={filters}
                  onFiltersChange={setFilters}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              </Panel>
            ) : null}

            {selectedDetection ? (
              <div className="order-2 lg:order-none">
                <DetectionZoomReview
                  inspection={inspection}
                  detection={selectedDetection}
                  onClose={() => setSelectedId(null)}
                  onReviewed={handleReviewed}
                />
              </div>
            ) : inspection.status === "completed" && inspection.detections.length > 0 ? (
              <Panel className="order-2 border-dashed p-5 text-center lg:order-none">
                <ScanSearch className="mx-auto size-6 text-primary" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-foreground">No finding selected</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Select any bounding box on the PCB board or a row in the findings list to compare
                  Tested vs Clean reference crops and record your review.
                </p>
              </Panel>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
