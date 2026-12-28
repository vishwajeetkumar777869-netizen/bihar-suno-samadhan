import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight, BadgeCheck, Building2, CheckCircle2, ClipboardList, Clock, FilePlus2, FileSearch, Hourglass, Info, PhoneCall, Search, Send, ShieldCheck, UserCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { BiharMap, StatCard } from "@/components/common";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { publicDataQuery } from "@/lib/data";
import { FAQS } from "@/lib/site-content";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicDataQuery),
  head: () => ({
    meta: [
      { title: "Bihar Grievance Management System — Register and track complaints" },
      { name: "description", content: "Register a complaint with any Bihar government department, get a unique Grievance ID and track it until it is resolved." },
      { property: "og:title", content: "Bihar Grievance Management System" },
      { property: "og:description", content: "Register a complaint, get a Grievance ID and track every step across all 38 districts of Bihar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
  errorComponent: () => <HomeBody />,
  notFoundComponent: () => <HomeBody />,
});

function Home() {
  return <HomeBody />;
}

const STEPS = [
  { icon: FilePlus2, title: "Register", text: "Sign in, choose your district, block and department, describe the problem and attach a photo." },
  { icon: Send, title: "Routed", text: "The administration forwards it to your District Magistrate, who assigns the right department." },
  { icon: UserCheck, title: "Action", text: "A department officer works on it and uploads an Action Taken Report with proof." },
  { icon: BadgeCheck, title: "Verified & closed", text: "The Head of Department and DM verify the work. You rate the resolution." },
];

function HomeBody() {
  const { data } = useQuery(publicDataQuery);
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [district, setDistrict] = useState<string | null>(null);
  const stats = data?.stats;
  const values = Object.fromEntries((stats?.byDistrict ?? []).map((d) => [d.id, d.total]));
  const selected = district ? data?.districts.find((d) => d.id === district) : undefined;
  const selectedStats = stats?.byDistrict.find((d) => d.id === district);
  const n = (v: number | undefined) => (v === undefined ? "—" : v.toLocaleString("en-IN"));

  const onTrack = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) void navigate({ to: "/track", search: { id: code.trim().toUpperCase() } });
  };

  return (
    <SiteLayout>
      <section className="hero-surface text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
              <ShieldCheck className="size-3.5 text-saffron" /> Serving all 38 districts of Bihar
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
              Your complaint, <span className="text-saffron">heard and resolved.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/75 sm:text-lg">
              Register a grievance with any government department, receive a unique Grievance ID and follow every step — from your District Magistrate to the officer on the ground.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="saffron" size="lg">
                <Link to="/portal/$role/$section" params={{ role: "citizen", section: "new" }}>
                  <FilePlus2 className="size-4" /> Register a Complaint
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white">
                <Link to="/track">
                  <FileSearch className="size-4" /> Track Your Complaint
                </Link>
              </Button>
            </div>
            <form onSubmit={onTrack} className="mt-8 max-w-md rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <label htmlFor="hero-track" className="px-1 text-xs font-medium text-white/70">
                Check complaint status
              </label>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input
                  id="hero-track"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. BGR-2026-SIW-001001"
                  className="border-white/20 bg-white/95 text-navy placeholder:text-navy/45"
                />
                <Button type="submit" variant="royal">
                  <Search className="size-4" /> Track
                </Button>
              </div>
            </form>
          </div>
          <div className="rounded-2xl border border-white/12 bg-white/6 p-4 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">Complaints by district</p>
              <p className="text-xs text-white/60">Select a district</p>
            </div>
            <BiharMap values={values} selected={district} onSelect={setDistrict} tone="onDark" className="mt-3" />
            <div className="mt-3 rounded-lg bg-white/10 px-4 py-3 text-sm">
              {selected ? (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                  <span className="font-semibold">{selected.name}</span>
                  <span className="text-white/75">
                    {n(selectedStats?.total ?? 0)} registered · {n(selectedStats?.resolved ?? 0)} resolved
                  </span>
                </div>
              ) : (
                <span className="text-white/70">Click any district on the map to see its complaint figures.</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard label="Total Complaints" value={n(stats?.total)} icon={ClipboardList} tone="royal" hint="All registered complaints" />
          <StatCard label="Resolved" value={n(stats?.resolved)} icon={CheckCircle2} tone="success" hint="Successfully resolved" />
          <StatCard label="Pending" value={n(stats?.pending)} icon={Hourglass} tone="warning" hint="Awaiting action" />
          <StatCard label="In Progress" value={n(stats?.inProgress)} icon={Clock} tone="purple" hint="Currently being processed" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-royal">How it works</p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">From complaint to resolution in four steps</h2>
          </div>
          <Button asChild variant="link" className="px-0 text-royal">
            <Link to="/how-it-works">
              See the full process <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-xl border bg-card p-5 shadow-card">
              <span className="absolute right-4 top-4 font-display text-3xl font-semibold text-muted-foreground/25">0{i + 1}</span>
              <span className="grid size-11 place-items-center rounded-lg bg-royal/10 text-royal">
                <s.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-royal">Department directory</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Which department handles your problem?</h2>
            </div>
            <Button asChild variant="outline">
              <Link to="/departments">View all departments</Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.departments ?? []).filter((d) => d.active).slice(0, 8).map((d) => (
              <Link key={d.id} to="/departments" className="group rounded-xl border bg-background p-4 transition-shadow hover:shadow-lift">
                <span className="grid size-10 place-items-center rounded-lg bg-navy text-navy-foreground">
                  <Building2 className="size-5" />
                </span>
                <h3 className="mt-3 text-sm font-semibold group-hover:text-royal">{d.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{d.description}</p>
                <p className="mt-3 text-xs font-medium text-muted-foreground">Resolution within {d.sla_days} days</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-royal">Important information</p>
          <h2 className="mt-2 text-2xl font-semibold">Before you register</h2>
          <ul className="mt-6 space-y-3">
            {[
              "Complaints can be registered online at any time, on any day.",
              "Save your Grievance ID — you need it to track status without signing in.",
              "Attach a clear photograph or PDF (up to 5 files, 5 MB each) to speed up action.",
              "If a complaint is not resolved by its deadline, it is automatically raised to a higher authority.",
            ].map((t) => (
              <li key={t} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border bg-card p-3.5 text-sm">
                <Info className="mt-0.5 size-4 text-royal" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl bg-navy p-5 text-navy-foreground">
            <span className="grid size-11 place-items-center rounded-full bg-white/10">
              <PhoneCall className="size-5 text-saffron" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Grievance Helpline</p>
              <p className="text-sm text-white/70">Need help filing a complaint? See helpline timings and contact details.</p>
              <Link to="/contact" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-saffron hover:underline">
                Contact us <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-royal">Frequently asked questions</p>
          <h2 className="mt-2 text-2xl font-semibold">Common questions</h2>
          <Accordion type="single" collapsible className="mt-4">
            {FAQS.slice(0, 5).map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left text-sm font-medium">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </SiteLayout>
  );
}
