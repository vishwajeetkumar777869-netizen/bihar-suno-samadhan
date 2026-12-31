import { useLanguage } from "@/lib/language";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSearch, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { EmptyState, ErrorBlock, LoadingBlock, Panel, StatusBadge, Timeline } from "@/components/common";
import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useReference, useSessionUser } from "@/lib/data";
import { formatDate, isOverdue, STAGE_LABEL, type Stage } from "@/lib/domain";
import { trackGrievance } from "@/lib/portal.functions";

export const Route = createFileRoute("/track")({
  validateSearch: z.object({ id: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Track Your Complaint — Siwan Grievance Management System" },
      { name: "description", content: "Enter your Grievance ID to see the current status and timeline of your complaint." },
      { property: "og:title", content: "Track your complaint" },
      { property: "og:description", content: "Check the status of a grievance registered on the Siwan Grievance Management System." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Track,
});

function Track() {
  const { t } = useLanguage();
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const ref = useReference();
  const { user } = useSessionUser();
  const [value, setValue] = useState(id ?? "");
  useEffect(() => setValue(id ?? ""), [id]);
  const code = id?.trim().toUpperCase() ?? "";
  const query = useQuery({
    queryKey: ["track", code],
    queryFn: () => trackGrievance({ data: { code } }),
    enabled: code.length > 0,
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = value.trim().toUpperCase();
    void navigate({ to: ".", search: next ? { id: next } : {} });
  };
  const g = query.data;

  return (
    <SiteLayout>
      <PageHero eyebrow="Track complaint" title="Check the status of your complaint" text="Enter the Grievance ID you received when you registered the complaint.">
        <form onSubmit={onSubmit} className="grid max-w-lg grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t("e.g. BGR-2026-SIW-001001")}
            aria-label={t("Grievance ID")}
            className="h-11 border-white/20 bg-white/95 text-navy placeholder:text-navy/45"
          />
          <Button type="submit" variant="saffron" className="h-11">
            <Search className="size-4" /> {t("Track")}</Button>
        </form>
      </PageHero>
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        {!code ? (
          <EmptyState icon={FileSearch} title="Enter a Grievance ID" text="The ID looks like BGR-2026-SIW-001001 and is printed on your acknowledgement." />
        ) : query.isPending ? (
          <LoadingBlock label="Looking up your complaint…" />
        ) : query.isError ? (
          <ErrorBlock message="The complaint could not be looked up. Please try again." onRetry={() => void query.refetch()} />
        ) : !g ? (
          <EmptyState icon={FileSearch} title="No complaint found" text={t("We could not find a complaint with the ID {code}. Check the ID and try again.", { code })} />
        ) : (
          <div className="space-y-5">
            <Panel>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">{t("Grievance ID")}</p>
                  <p className="font-display text-xl font-semibold">{g.code}</p>
                </div>
                <StatusBadge status={g.status} className="text-sm" />
              </div>
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                {[
                  ["District", ref.districtName(g.district_id)],
                  ["Department", ref.departmentName(g.department_id)],
                  ["Category", g.category],
                  ["Registered on", formatDate(g.created_at)],
                  [g.resolved_at ? "Resolved on" : "Expected by", formatDate(g.resolved_at ?? g.deadline)],
                  ["Currently", STAGE_LABEL[g.stage as Stage] ?? g.stage],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted-foreground">{t(k ?? "")}</dt>
                    <dd className="mt-0.5 font-medium">{t(v ?? "")}</dd>
                  </div>
                ))}
              </dl>
              {isOverdue(g) && (
                <p className="mt-4 rounded-md bg-st-escalated/10 px-3 py-2 text-sm text-st-escalated">
                  {t("This complaint has crossed its deadline and has been raised to a higher authority.")}</p>
              )}
            </Panel>
            <Panel title="Complaint timeline">
              <Timeline events={g.events} />
            </Panel>
            <p className="text-center text-sm text-muted-foreground">
              {t("Full details and documents are visible to the complainant after signing in.")}{" "}
              <Link to={user ? "/portal" : "/login"} className="font-medium text-royal hover:underline">
                {t(user ? "Open my dashboard" : "Sign in")}
              </Link>
            </p>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
