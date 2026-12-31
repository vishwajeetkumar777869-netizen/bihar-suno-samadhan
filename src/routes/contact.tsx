import { useLanguage } from "@/lib/language";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, FileSearch, Mail, PhoneCall } from "lucide-react";

import { PageHero, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { HELPLINE } from "@/lib/site-content";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact and Helpline — Siwan Grievance Management System" },
      { name: "description", content: "Grievance helpline number, email and timings for help with registering or tracking a complaint." },
      { property: "og:title", content: "Contact and Grievance Helpline" },
      { property: "og:description", content: "Get help registering or tracking a complaint on the Siwan Grievance Management System." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { t } = useLanguage();
  const items = [
    { icon: PhoneCall, label: "Grievance Helpline (toll-free)", value: HELPLINE.phone, href: `tel:${HELPLINE.phone.replace(/[^0-9]/g, "")}` },
    { icon: Mail, label: "Email", value: HELPLINE.email, href: `mailto:${HELPLINE.email}` },
    { icon: Clock, label: "Helpline timings", value: HELPLINE.hours, href: null },
  ];
  return (
    <SiteLayout>
      <PageHero eyebrow="Contact us" title="We are here to help" text="For help with registering a complaint or understanding its status, reach the grievance helpline. For an update on a specific complaint, tracking it is the fastest way." />
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {items.map((it) => (
            <div key={it.label} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border bg-card p-5 shadow-card">
              <span className="grid size-11 place-items-center rounded-lg bg-royal/10 text-royal">
                <it.icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t(it.label)}</p>
                {it.href ? (
                  <a href={it.href} className="mt-0.5 block break-words text-base font-semibold text-foreground hover:text-royal">
                    {t(it.value)}
                  </a>
                ) : (
                  <p className="mt-0.5 text-base font-semibold">{t(it.value)}</p>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-navy p-6 text-navy-foreground">
          <FileSearch className="size-7 text-saffron" />
          <h2 className="mt-4 text-xl font-semibold">{t("Looking for an update?")}</h2>
          <p className="mt-2 text-sm text-white/75">{t("Enter your Grievance ID to see the current status and every step taken so far.")}</p>
          <Button asChild variant="saffron" className="mt-5">
            <Link to="/track">{t("Track your complaint")}</Link>
          </Button>
        </div>
      </section>
    </SiteLayout>
  );
}
