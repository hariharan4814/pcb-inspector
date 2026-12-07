import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock, FileText } from "lucide-react";

import { ToneBadge } from "@/components/common/Indeterminate";
import { buttonVariants } from "@/components/ui/button";
import { getInspectionReportUrl } from "@/lib/api/config";
import { formatDateTime } from "@/lib/inspections/format";
import { detectorLabel } from "@/lib/inspections/status";
import type { Inspection } from "@/lib/inspections/types";
import { cn } from "@/lib/utils";

import { StatusBadge } from "./badges";

function FindingsCell({ inspection }: { inspection: Inspection }) {
  if (inspection.status !== "completed") {
    return <span className="text-muted-foreground">—</span>;
  }

  const total = inspection.detections.length;
  if (total === 0) {
    return <span className="tabular-nums text-muted-foreground">0</span>;
  }

  const needsReview = inspection.detections.filter((d) => d.review_status === "pending").length;
  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <span className="font-medium tabular-nums text-foreground">{total}</span>
      {needsReview > 0 ? (
        <ToneBadge tone="warning">
          <Clock aria-hidden="true" />
          {needsReview} needs review
        </ToneBadge>
      ) : (
        <ToneBadge tone="success">
          <CheckCircle2 aria-hidden="true" />
          Reviewed
        </ToneBadge>
      )}
    </div>
  );
}

function DetailsLink({ id }: { id: number }) {
  return (
    <Link
      to="/inspections/$id"
      params={{ id: String(id) }}
      aria-label={`View details for inspection #${id}`}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "group")}
    >
      View details
      <ArrowRight
        className="transition-transform duration-150 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

export function InspectionTable({
  inspections,
  dimmed = false,
}: {
  inspections: Inspection[];
  dimmed?: boolean;
}) {
  return (
    <div
      className={cn("transition-opacity duration-150", dimmed && "opacity-60")}
      aria-busy={dimmed}
    >
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Inspections, newest first</caption>
          <thead>
            <tr className="border-b border-border bg-muted/35 text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2.5 font-medium">
                ID
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Batch
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Detector
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Created
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Status
              </th>
              <th scope="col" className="px-3 py-2.5 font-medium">
                Findings
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {inspections.map((inspection) => (
              <tr
                key={inspection.id}
                className="border-b border-border transition-colors duration-150 last:border-b-0 hover:bg-muted/45"
              >
                <td className="px-4 py-2.5 font-mono text-xs font-medium text-foreground">
                  #{inspection.id}
                </td>
                <td className="px-3 py-2.5 font-medium text-foreground">
                  {inspection.batch_id || <span className="text-muted-foreground">—</span>}
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">
                  {detectorLabel(inspection.detector_name)}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                  {formatDateTime(inspection.created_at)}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={inspection.status} />
                </td>
                <td className="px-3 py-2.5">
                  <FindingsCell inspection={inspection} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <a
                      href={getInspectionReportUrl(inspection.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open printable report for inspection #${inspection.id}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      <FileText aria-hidden="true" />
                      Open report
                    </a>
                    <DetailsLink id={inspection.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-border md:hidden" aria-label="Inspections, newest first">
        {inspections.map((inspection) => (
          <li key={inspection.id} className="space-y-3 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-sm font-medium text-foreground">
                #{inspection.id}
              </span>
              <StatusBadge status={inspection.status} />
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Batch</dt>
              <dd>{inspection.batch_id || "—"}</dd>
              <dt className="text-muted-foreground">Detector</dt>
              <dd>{detectorLabel(inspection.detector_name)}</dd>
              <dt className="text-muted-foreground">Created</dt>
              <dd>{formatDateTime(inspection.created_at)}</dd>
              <dt className="text-muted-foreground">Findings</dt>
              <dd>
                <FindingsCell inspection={inspection} />
              </dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <DetailsLink id={inspection.id} />
              <a
                href={getInspectionReportUrl(inspection.id)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <FileText aria-hidden="true" />
                Open report
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InspectionTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" aria-busy="true">
      <span className="sr-only" role="status">
        Loading inspections
      </span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-4 py-3.5">
          <div className="h-4 w-12 rounded bg-muted" />
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="h-4 w-36 rounded bg-muted" />
          <div className="ml-auto h-8 w-24 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
