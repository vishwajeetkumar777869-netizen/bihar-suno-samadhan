import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";

import { PortalShell } from "@/components/portal/Shell";
import { isRole } from "@/lib/domain";

export const Route = createFileRoute("/portal/$role")({
  beforeLoad: ({ params }) => {
    if (!isRole(params.role)) throw notFound();
  },
  component: RoleLayout,
});

function RoleLayout() {
  const { role } = Route.useParams();
  if (!isRole(role)) return null;
  return (
    <PortalShell role={role}>
      <Outlet />
    </PortalShell>
  );
}
