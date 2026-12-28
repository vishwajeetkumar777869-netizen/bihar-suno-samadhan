import { Construction } from "lucide-react";

import { EmptyState, Panel } from "@/components/common";
import type { Role } from "@/lib/domain";
import { SECTIONS } from "@/lib/nav";

import { PageTitle } from "./Shell";

// The dashboard screens are not built yet; each menu item opens this notice.
export function SectionView({ role, section }: { role: Role; section: string }) {
  const current = SECTIONS[role].find((s) => s.key === section);
  return (
    <>
      <PageTitle title={current?.label ?? "Page not found"} description={current?.description} />
      <Panel>
        <EmptyState
          icon={Construction}
          title={current ? "This screen is not built yet" : "This page does not exist"}
          text={current ? "The menu, sign-in and saved data are ready. The content of this screen is still to be added." : "Choose a page from the menu."}
        />
      </Panel>
    </>
  );
}
