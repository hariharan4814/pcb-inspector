import {
  AlertCircle,
  CheckCircle2,
  CircleSlash,
  Clock,
  Loader2,
  PencilLine,
  type LucideIcon,
} from "lucide-react";

import { ToneBadge } from "@/components/common/Indeterminate";
import {
  REVIEW_LABELS,
  REVIEW_TONES,
  STATUS_LABELS,
  STATUS_TONES,
  defectColor,
  defectLabel,
  isInspectionStatus,
} from "@/lib/inspections/status";
import type { InspectionStatus, ReviewStatus } from "@/lib/inspections/types";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<InspectionStatus, LucideIcon> = {
  processing: Loader2,
  completed: CheckCircle2,
  failed: AlertCircle,
};

export function StatusBadge({ status }: { status: string }) {
  if (!isInspectionStatus(status)) {
    return <ToneBadge tone="neutral">{status}</ToneBadge>;
  }
  const Icon = STATUS_ICONS[status];
  return (
    <ToneBadge tone={STATUS_TONES[status]}>
      <Icon className={status === "processing" ? "animate-spin" : undefined} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </ToneBadge>
  );
}

const REVIEW_ICONS: Record<ReviewStatus, LucideIcon> = {
  pending: Clock,
  confirmed: CheckCircle2,
  rejected: CircleSlash,
  corrected: PencilLine,
};

export function ReviewBadge({
  state,
  correctedClassName,
}: {
  state: ReviewStatus;
  correctedClassName?: string | undefined;
}) {
  const Icon = REVIEW_ICONS[state] ?? Clock;
  const label = REVIEW_LABELS[state] ?? state;
  return (
    <ToneBadge tone={REVIEW_TONES[state] ?? "neutral"}>
      <Icon aria-hidden="true" />
      {state === "corrected" && correctedClassName
        ? `${label}: ${defectLabel(correctedClassName)}`
        : label}
    </ToneBadge>
  );
}

/** Colour swatch plus plain-language label and optional canonical backend code. */
export function DefectTag({
  defectClass,
  showCode = false,
  className,
}: {
  defectClass: string;
  showCode?: boolean;
  className?: string;
}) {
  const label = defectLabel(defectClass);
  return (
    <span
      className={cn(
        "inline-flex min-w-0 items-center gap-2 text-sm font-medium text-foreground",
        className,
      )}
    >
      <span
        className="size-3 shrink-0 rounded-[3px] border border-foreground/15"
        style={{ backgroundColor: defectColor(defectClass) }}
        aria-hidden="true"
      />
      <span className="truncate">{label}</span>
      {showCode && label.toLowerCase() !== defectClass.toLowerCase() ? (
        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted-foreground">
          {defectClass}
        </span>
      ) : null}
    </span>
  );
}
