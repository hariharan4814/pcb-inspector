import { Download, Maximize, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { IconButton } from "@/components/common/IconButton";
import { Spinner } from "@/components/common/Indeterminate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatConfidence } from "@/lib/inspections/format";
import { clampPan, fitScale, imageRect, type Size } from "@/lib/inspections/geometry";
import { defectColor, defectLabel } from "@/lib/inspections/status";
import type { Detection, Inspection } from "@/lib/inspections/types";
import { cn } from "@/lib/utils";

import { DefectTag } from "./badges";

export type ViewerKind = "tested" | "reference";

interface ViewState {
  scale: number | null;
  pan: { x: number; y: number };
}

const FIT_VIEW: ViewState = { scale: null, pan: { x: 0, y: 0 } };
const ZOOM_STEP = 1.25;

/** Keeps /media/ URLs relative to the active origin so Vite's proxy and canvas crops stay same-origin. */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(
      url,
      typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1",
    );
    if (parsed.pathname.startsWith("/media/")) {
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    /* Return original url if parsing fails. */
  }
  return url;
}

interface ImageViewerProps {
  inspection: Inspection;
  detections: Detection[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export function ImageViewer({ inspection, detections, selectedId, onSelect }: ImageViewerProps) {
  const referenceAvailable = Boolean(inspection.reference_display_image_url);
  const [mode, setMode] = useState<ViewerKind>("tested");
  const [showBoxes, setShowBoxes] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [view, setView] = useState<ViewState>(FIT_VIEW);
  const [container, setContainer] = useState<Size>({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragCleanup = useRef<(() => void) | null>(null);
  const dragMoved = useRef(false);
  const boxesSwitchId = useId();
  const labelsSwitchId = useId();
  const [focusedBox, setFocusedBox] = useState<number | null>(null);

  useEffect(() => {
    if (!referenceAvailable && mode === "reference") {
      setMode("tested");
    }
  }, [referenceAvailable, mode]);

  useEffect(() => {
    setView(FIT_VIEW);
    setLoaded(false);
    setLoadError(false);
  }, [mode, inspection.id]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () =>
      setContainer({ width: element.clientWidth, height: element.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => dragCleanup.current?.(), []);

  const imageSize: Size = useMemo(
    () =>
      inspection.width && inspection.height
        ? { width: inspection.width, height: inspection.height }
        : { width: 640, height: 640 },
    [inspection.width, inspection.height],
  );

  const fit = fitScale(container, imageSize);
  const scale = view.scale ?? fit;
  const pan = useMemo(
    () => clampPan(container, imageSize, scale, view.pan),
    [container, imageSize, scale, view.pan],
  );
  const stage = imageRect(container, imageSize, scale, pan);
  const pannable = stage.width > container.width + 0.5 || stage.height > container.height + 0.5;
  const minScale = Math.min(fit, 1) * 0.5;
  const maxScale = Math.max(8, fit * 4);

  const zoomBy = useCallback(
    (factor: number) => {
      setView((previous) => {
        const from = previous.scale ?? fit;
        const next = Math.min(maxScale, Math.max(minScale, from * factor));
        const ratio = next / from;
        return { scale: next, pan: { x: previous.pan.x * ratio, y: previous.pan.y * ratio } };
      });
    },
    [fit, maxScale, minScale],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragMoved.current = false;
    if (event.button !== 0 || !pannable) return;
    const start = { x: event.clientX, y: event.clientY, pan };
    const move = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - start.x;
      const dy = moveEvent.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved.current = true;
      if (!dragMoved.current) return;
      setView((previous) => ({
        scale: previous.scale ?? fit,
        pan: { x: start.pan.x + dx, y: start.pan.y + dy },
      }));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      dragCleanup.current = null;
    };
    dragCleanup.current?.();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    dragCleanup.current = stop;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && selectedId !== null) {
      event.preventDefault();
      onSelect(null);
      return;
    }
    if (event.target !== event.currentTarget) return;
    const step = 40;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const delta = moves[event.key];
    if (delta && pannable) {
      event.preventDefault();
      setView((previous) => ({
        scale: previous.scale ?? fit,
        pan: { x: pan.x + delta[0], y: pan.y + delta[1] },
      }));
    } else if (event.key === "+" || event.key === "=") {
      zoomBy(ZOOM_STEP);
    } else if (event.key === "-") {
      zoomBy(1 / ZOOM_STEP);
    }
  };

  const rawDisplayUrl =
    mode === "reference" ? inspection.reference_display_image_url : inspection.display_image_url;
  const displayUrl = resolveMediaUrl(rawDisplayUrl);
  const srcWithRetry =
    displayUrl && retryCount > 0
      ? `${displayUrl}${displayUrl.includes("?") ? "&" : "?"}retry=${retryCount}`
      : displayUrl;

  const originalDownloadUrl = resolveMediaUrl(
    mode === "reference" ? inspection.reference_image_url : inspection.image_url,
  );

  const selectBox = (id: number) => {
    if (dragMoved.current) return;
    onSelect(selectedId === id ? null : id);
  };

  const boxesVisible =
    mode === "tested" && showBoxes && !loadError && inspection.width > 0 && inspection.height > 0;
  const orderedDetections = useMemo(() => {
    if (selectedId === null) return detections;
    const unselected = detections.filter((d) => d.id !== selectedId);
    const active = detections.find((d) => d.id === selectedId);
    return active ? [...unselected, active] : detections;
  }, [detections, selectedId]);

  const classesShown = useMemo(
    () => [...new Set(detections.map((detection) => detection.class_name))],
    [detections],
  );
  const fontSize = 11.5 / scale;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          {referenceAvailable ? (
            <div
              role="group"
              aria-label="Board view"
              className="inline-flex rounded-md border border-border bg-muted p-0.5"
            >
              {(["tested", "reference"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mode === option}
                  onClick={() => setMode(option)}
                  className={cn(
                    "cursor-pointer rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                    mode === option
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option === "tested" ? "Tested board" : "Clean reference"}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-semibold text-foreground">Tested board</span>
          )}

          {mode === "tested" && inspection.status === "completed" && detections.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Switch id={boxesSwitchId} checked={showBoxes} onCheckedChange={setShowBoxes} />
                <Label htmlFor={boxesSwitchId} className="text-xs font-normal text-foreground">
                  Show boxes
                </Label>
              </div>
              {showBoxes ? (
                <div className="flex items-center gap-1.5">
                  <Switch
                    id={labelsSwitchId}
                    checked={showLabels}
                    onCheckedChange={setShowLabels}
                  />
                  <Label htmlFor={labelsSwitchId} className="text-xs font-normal text-foreground">
                    Labels
                  </Label>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <IconButton
            label="Zoom out"
            size="sm"
            className="size-8"
            onClick={() => zoomBy(1 / ZOOM_STEP)}
            disabled={loadError || scale <= minScale + 1e-6}
          >
            <ZoomOut aria-hidden="true" />
          </IconButton>
          <span
            className="w-12 text-center text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
          >
            <span className="sr-only">Zoom </span>
            {Math.round(scale * 100)}%
          </span>
          <IconButton
            label="Zoom in"
            size="sm"
            className="size-8"
            onClick={() => zoomBy(ZOOM_STEP)}
            disabled={loadError || scale >= maxScale - 1e-6}
          >
            <ZoomIn aria-hidden="true" />
          </IconButton>
          <IconButton
            label="Fit to view"
            size="sm"
            className="size-8"
            onClick={() => setView(FIT_VIEW)}
            disabled={loadError}
          >
            <Maximize aria-hidden="true" />
          </IconButton>
          <IconButton
            label="Reset zoom to 100%"
            size="sm"
            className="size-8"
            onClick={() => setView({ scale: 1, pan: { x: 0, y: 0 } })}
            disabled={loadError}
          >
            <RotateCcw aria-hidden="true" />
          </IconButton>
          {originalDownloadUrl ? (
            <a
              href={originalDownloadUrl}
              download
              aria-label={`Download original ${mode} image`}
              title={`Download original ${mode} image`}
              className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground shadow-xs transition-colors duration-150 hover:bg-muted"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Original</span>
            </a>
          ) : null}
        </div>
      </div>

      {/* Dark uncluttered PCB inspection stage so tracks and selected regions stand out */}
      <div
        ref={viewportRef}
        tabIndex={0}
        role="group"
        aria-label={`${mode === "tested" ? "Tested PCB" : "Clean reference"} image viewer. Use arrow keys to pan, plus or minus to zoom, and Escape to clear selection.`}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative h-[min(58vh,480px)] min-h-[300px] w-full overflow-hidden bg-viewer-surface select-none",
          pannable && "cursor-grab touch-none active:cursor-grabbing",
        )}
      >
        {srcWithRetry && !loadError ? (
          <div
            data-testid="image-stage"
            className="absolute"
            style={{ left: stage.left, top: stage.top, width: stage.width, height: stage.height }}
          >
            <img
              src={srcWithRetry}
              alt={
                mode === "tested"
                  ? "Tested PCB image in detector orientation"
                  : "Aligned clean reference PCB image (display only)"
              }
              draggable={false}
              onLoad={() => {
                setLoaded(true);
                setLoadError(false);
              }}
              onError={() => {
                setLoaded(false);
                setLoadError(true);
              }}
              className="block size-full"
            />
            {boxesVisible ? (
              <svg
                data-testid="detection-overlay"
                viewBox={`0 0 ${inspection.width} ${inspection.height}`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible"
              >
                {orderedDetections.map((detection) => {
                  const [xMin, yMin, xMax, yMax] = detection.bbox_xyxy;
                  const selected = detection.id === selectedId;
                  const classColor = defectColor(detection.class_name);
                  const strokeColor = selected ? "var(--selection)" : classColor;
                  const boxWidth = Math.max(0, xMax - xMin);
                  const boxHeight = Math.max(0, yMax - yMin);
                  const text = `${defectLabel(detection.class_name)} ${formatConfidence(detection.confidence)}`;
                  const shortText = `#${detection.id} ${defectLabel(detection.class_name)}`;
                  const pillText = selected ? text : shortText;
                  const labelHeight = fontSize * 1.45;
                  const labelWidth = pillText.length * fontSize * 0.56 + fontSize * 0.9;
                  const labelY = yMin - labelHeight < 0 ? yMin : yMin - labelHeight;
                  const labelX = Math.min(xMin, Math.max(0, inspection.width - labelWidth));

                  return (
                    <g
                      key={detection.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      aria-label={`${text} confidence, finding ${detection.id}`}
                      data-detection-id={detection.id}
                      className="cursor-pointer"
                      style={{ outline: "none" }}
                      onFocus={() => setFocusedBox(detection.id)}
                      onBlur={() =>
                        setFocusedBox((current) => (current === detection.id ? null : current))
                      }
                      onPointerDown={() => {
                        dragMoved.current = false;
                      }}
                      onClick={() => selectBox(detection.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelect(selected ? null : detection.id);
                        }
                      }}
                    >
                      {selected ? (
                        <rect
                          x={xMin}
                          y={yMin}
                          width={boxWidth}
                          height={boxHeight}
                          fill="none"
                          stroke="var(--viewer-surface)"
                          strokeWidth={6}
                          vectorEffect="non-scaling-stroke"
                          pointerEvents="none"
                        />
                      ) : null}
                      <rect
                        className="box transition-[stroke-width,fill-opacity] duration-150"
                        x={xMin}
                        y={yMin}
                        width={boxWidth}
                        height={boxHeight}
                        fill={strokeColor}
                        fillOpacity={selected ? 0.16 : 0.04}
                        stroke={strokeColor}
                        strokeWidth={selected ? 3.5 : 2}
                        vectorEffect="non-scaling-stroke"
                        pointerEvents="all"
                      />
                      {focusedBox === detection.id ? (
                        <rect
                          x={xMin}
                          y={yMin}
                          width={boxWidth}
                          height={boxHeight}
                          fill="none"
                          stroke="var(--viewer-foreground)"
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                          vectorEffect="non-scaling-stroke"
                          pointerEvents="none"
                        />
                      ) : null}
                      {showLabels || selected ? (
                        <>
                          <rect
                            x={labelX}
                            y={labelY}
                            width={labelWidth}
                            height={labelHeight}
                            rx={2 / scale}
                            fill={strokeColor}
                            pointerEvents="all"
                          />
                          <text
                            x={labelX + fontSize * 0.45}
                            y={labelY + labelHeight * 0.72}
                            fontSize={fontSize}
                            fontWeight={selected ? 700 : 500}
                            fill={selected ? "var(--viewer-surface)" : "var(--primary-foreground)"}
                            pointerEvents="none"
                          >
                            {pillText}
                          </text>
                        </>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            ) : null}
          </div>
        ) : null}

        {!loaded && !loadError && srcWithRetry ? (
          <div
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-xs text-viewer-foreground/80"
          >
            <Spinner />
            Loading board image…
          </div>
        ) : null}

        {loadError ? (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-viewer-foreground"
          >
            <p className="text-sm font-medium">The image could not be loaded</p>
            <p className="max-w-md text-xs text-viewer-foreground/75">
              Verify that Django is running and Vite is proxying /media/ requests.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setLoadError(false);
                setRetryCount((n) => n + 1);
              }}
            >
              Try loading again
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
        {mode === "tested" && boxesVisible && classesShown.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-foreground">Defect classes:</span>
            {classesShown.map((defectClass) => (
              <DefectTag key={defectClass} defectClass={defectClass} className="text-xs" />
            ))}
          </div>
        ) : mode === "reference" ? (
          <span>
            Clean aligned reference (display only). Switch to Tested board to select findings.
          </span>
        ) : (
          <span>
            Origin: top-left of tested image ({inspection.width} × {inspection.height} px).
          </span>
        )}
        <span className="text-[11px]">Click a box or row to zoom &amp; compare</span>
      </div>
    </div>
  );
}
