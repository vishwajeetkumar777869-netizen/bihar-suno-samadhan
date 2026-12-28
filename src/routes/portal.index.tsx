import { createFileRoute, Navigate } from "@tanstack/react-router";

import { ErrorBlock, LoadingBlock } from "@/components/common";
import { homeRole, useMe } from "@/lib/data";

export const Route = createFileRoute("/portal/")({
  component: PortalIndex,
});

function PortalIndex() {
  const me = useMe();
  if (me.isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <ErrorBlock message="Your account could not be loaded." onRetry={() => void me.refetch()} />
      </div>
    );
  }
  if (!me.data) return <div className="min-h-screen bg-background"><LoadingBlock label="Opening your dashboard…" /></div>;
  return <Navigate to="/portal/$role/$section" params={{ role: homeRole(me.data), section: "overview" }} replace />;
}
