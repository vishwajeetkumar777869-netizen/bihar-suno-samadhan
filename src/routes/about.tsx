import { useLanguage } from "@/lib/language";
import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, Eye, Layers, ShieldCheck, Timer, Users } from "lucide-react";

import { PageHero, SignedOutCta, SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Siwan Grievance Management System" },
      { name: "description", content: "What the Siwan Grievance Management System is, who uses it and how it keeps complaint handling transparent." },
      { property: "og:title", content: "About the Siwan Grievance Management System" },
      { property: "og:description", content: "A single portal connecting citizens, District Magistrates, department heads and officers across Siwan district." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

const POINTS = [
  { icon: Eye, title: "Transparent", text: "Every action on a complaint is recorded on a timeline the citizen can see." },
  { icon: Timer, title: "Time-bound", text: "Each department has a resolution time. Overdue complaints are raised to a higher authority automatically." },
  { icon: ShieldCheck, title: "Accountable", text: "Officers must upload proof of action before a complaint can be closed." },
  { icon: Layers, title: "One system, five dashboards", text: "Citizens, the Super Admin, District Magistrates, Heads of Department and Officers each get their own workspace." },
  { icon: Users, title: "Role-based access", text: "A District Magistrate sees only their district; a department head only their department; an officer only assigned complaints." },
  { icon: BarChart3, title: "Measured", text: "Block and department performance is tracked so delays are visible and can be acted on." },
];

function About() {
  const { t } = useLanguage();
  return (
    <SiteLayout>
      <PageHero
        eyebrow="About us"
        title="A single window for public grievances in Siwan"
        text="The portal connects citizens with the district administration and government departments, so that every complaint has an owner, a deadline and a visible record."
      >
        <SignedOutCta />
      </PageHero>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POINTS.map((p) => (
            <div key={p.title} className="rounded-xl border bg-card p-5 shadow-card">
              <span className="grid size-11 place-items-center rounded-lg bg-royal/10 text-royal">
                <p.icon className="size-5" />
              </span>
              <h2 className="mt-4 text-base font-semibold">{t(p.title)}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(p.text)}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
