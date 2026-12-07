import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { InspectionDetailView } from "@/features/inspections/InspectionDetailView";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/inspections/$id")({
  head: () =>
    pageHead(
      "Inspection details",
      "Images, bounding boxes, zoomed comparison, and reviews for one PCB inspection.",
    ),
  component: InspectionDetailPage,
});

function InspectionDetailPage() {
  const { id } = Route.useParams();
  return (
    <InspectionDetailView
      key={id}
      inspectionId={id}
      headerActions={
        <>
          <Link to="/inspections" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <ArrowLeft aria-hidden="true" />
            History
          </Link>
          <Link
            to="/inspections/new"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus aria-hidden="true" />
            New inspection
          </Link>
        </>
      }
    />
  );
}
