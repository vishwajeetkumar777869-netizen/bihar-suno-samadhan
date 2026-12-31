import { useLanguage } from "@/lib/language";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { Building2, Search } from "lucide-react";
import { useState } from "react";

import { ErrorBlock } from "@/components/common";
import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { Input } from "@/components/ui/input";
import { publicDataQuery } from "@/lib/data";

export const Route = createFileRoute("/departments")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicDataQuery),
  head: () => ({
    meta: [
      { title: "Department Directory — Siwan Grievance Management System" },
      { name: "description", content: "Find the government department in Siwan district that handles your complaint, the issues it covers and its resolution time." },
      { property: "og:title", content: "Department Directory" },
      { property: "og:description", content: "Departments, complaint categories and resolution times on the Siwan Grievance Management System." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Departments,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorBlock message={error instanceof Error ? "The department directory could not be loaded." : "Something went wrong."} />
      </div>
    </SiteLayout>
  ),
  notFoundComponent: () => null,
});

function Departments() {
  const { t } = useLanguage();
  const { data } = useQuery(publicDataQuery);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = (data?.departments ?? []).filter(
    (d) => d.active && (!needle || (d.name + " " + t(d.name)).toLowerCase().includes(needle) || d.categories.some((c) => (c + " " + t(c)).toLowerCase().includes(needle))),
  );
  return (
    <SiteLayout>
      <PageHero eyebrow="Department directory" title="Find the right department" text="Choosing the correct department helps your complaint reach the right officer faster. Search by department or by problem.">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-navy/50" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search e.g. street light, ration card")}
            aria-label={t("Search departments")}
            className="border-white/20 bg-white/95 pl-9 text-navy placeholder:text-navy/45"
          />
        </div>
      </PageHero>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {list.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("No department matches “")}{q}”.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d) => (
              <article key={d.id} className="rounded-xl border bg-card p-5 shadow-card">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-lg bg-navy text-navy-foreground">
                    <Building2 className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">{t(d.name)}</h2>
                    <p className="truncate text-xs text-muted-foreground">{t(d.description)}</p>
                  </div>
                </div>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {d.categories.map((c) => (
                    <li key={c} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
                      {t(c)}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                  {t("Resolution time: ")}<span className="font-semibold text-foreground">{d.sla_days} {t("days")}</span>
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
