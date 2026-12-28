import { Construction } from "lucide-react";

import { EmptyState, Panel } from "@/components/common";
import type { Role } from "@/lib/domain";

import { PageTitle } from "./Shell";

// The complaint detail screen is not built yet.
export function GrievanceDetail({ id }: { role: Role; id: string }) {
  return (
    <>
      <PageTitle title="Complaint details" description={`Reference ${id}`} />
      <Panel>
        <EmptyState icon={Construction} title="This screen is not built yet" text="The complaint timeline and actions are still to be added here." />
      </Panel>
    </>
  );
}
