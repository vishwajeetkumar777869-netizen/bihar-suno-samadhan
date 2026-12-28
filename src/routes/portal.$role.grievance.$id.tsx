import { createFileRoute } from "@tanstack/react-router";

import { GrievanceDetail } from "@/components/portal/GrievanceDetail";
import { isRole } from "@/lib/domain";

export const Route = createFileRoute("/portal/$role/grievance/$id")({
  component: DetailPage,
});

function DetailPage() {
  const { role, id } = Route.useParams();
  if (!isRole(role)) return null;
  return <GrievanceDetail role={role} id={id} />;
}
