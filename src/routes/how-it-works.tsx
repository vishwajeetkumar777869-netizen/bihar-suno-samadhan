import { useLanguage } from "@/lib/language";
import { createFileRoute } from "@tanstack/react-router";

import { PageHero, SignedOutCta, SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQS, WORKFLOW_STEPS } from "@/lib/site-content";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — Siwan Grievance Management System" },
      { name: "description", content: "The eight steps a complaint goes through, from registration to verified resolution and citizen feedback, plus common questions." },
      { property: "og:title", content: "How a complaint is handled" },
      { property: "og:description", content: "Step by step: citizen, administration, District Magistrate, Head of Department, officer, verification and feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HowItWorks,
});

function HowItWorks() {
  const { t } = useLanguage();
  return (
    <SiteLayout>
      <PageHero eyebrow="How it works" title="Every complaint follows the same accountable path" text="Each step has a named authority. You can see where your complaint is at any moment.">
        <SignedOutCta />
      </PageHero>
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">{t("The complaint workflow")}</h2>
          <ol className="mt-6">
            {WORKFLOW_STEPS.map((s, i) => (
              <li key={s.title} className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-4 pb-7 last:pb-0">
                {i < WORKFLOW_STEPS.length - 1 && <span className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px bg-border" aria-hidden="true" />}
                <span className="grid size-9 place-items-center rounded-full bg-navy font-display text-sm font-semibold text-navy-foreground">{i + 1}</span>
                <div className="min-w-0 rounded-xl border bg-card p-4 shadow-card">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-royal">{t(s.who)}</p>
                  <h3 className="mt-1 text-base font-semibold">{t(s.title)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{t(s.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="text-2xl font-semibold">{t("Frequently asked questions")}</h2>
          <Accordion type="single" collapsible className="mt-4">
            {FAQS.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left text-sm font-medium">{t(f.q)}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">{t(f.a)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </SiteLayout>
  );
}
