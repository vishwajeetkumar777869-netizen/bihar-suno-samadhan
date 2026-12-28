import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SectionView } from "@/components/portal/SectionView";
import { isRole } from "@/lib/domain";

export const Route = createFileRoute("/portal/$role/$section")({
  validateSearch: z.object({
    q: z.string().optional(),
    status: z.string().optional(),
    district: z.string().optional(),
    department: z.string().optional(),
    range: z.string().optional(),
    page: z.number().default(1).catch(1),
  }),
  component: SectionPage,
});

function SectionPage() {
  const { role, section } = Route.useParams();
  if (!isRole(role)) return null;
  return <SectionView role={role} section={section} />;
}
