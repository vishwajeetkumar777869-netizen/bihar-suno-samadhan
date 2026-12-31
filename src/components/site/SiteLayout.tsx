import { LanguageSwitch, useLanguage } from "@/lib/language";
import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Menu } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { SignIn } from "@/components/auth-controls";
import { Logo, ThemeToggle, Wheel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSessionUser } from "@/lib/data";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About Us" },
  { to: "/departments", label: "Departments" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/track", label: "Track Complaint" },
  { to: "/contact", label: "Contact Us" },
] as const;

function AccountButton({ className }: { className?: string }) {
  const { t } = useLanguage();
  const { user } = useSessionUser();
  if (user) {
    return (
      <Button asChild variant="royal" {...(className ? { className } : {})}>
        <Link to="/portal">
          <LayoutDashboard className="size-4" /> {t("My Dashboard")}</Link>
      </Button>
    );
  }
  return (
    <Button asChild variant="royal" {...(className ? { className } : {})}>
      <Link to="/login">{t("Login / Register")}</Link>
    </Button>
  );
}

const TEXT_SIZES = [
  { label: "A-", name: "Smaller text", size: "93.75%" },
  { label: "A", name: "Normal text", size: "100%" },
  { label: "A+", name: "Larger text", size: "112.5%" },
] as const;

function TextSize() {
  const { t } = useLanguage();
  const [size, setSize] = useState("100%");
  useEffect(() => {
    document.documentElement.style.fontSize = size;
  }, [size]);
  return (
    <div className="flex items-center gap-0.5" role="group" aria-label={t("Text size")}>
      {TEXT_SIZES.map((item) => (
        <button
          key={item.label}
          type="button"
          aria-label={t(item.name)}
          aria-pressed={size === item.size}
          onClick={() => setSize(item.size)}
          className="grid h-6 min-w-6 place-items-center rounded px-1 text-[11px] font-semibold text-navy-foreground/80 transition-colors hover:bg-navy-foreground/15 aria-pressed:bg-navy-foreground aria-pressed:text-navy"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const { user } = useSessionUser();
  return (
    <div className="page-surface flex min-h-screen flex-col">
      <div className="tricolor h-1.5" />
      <div className="bg-sidebar text-navy-foreground">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-1 text-xs sm:px-6">
          <p className="truncate font-medium">
            {t("District Administration, Siwan ")}<span className="mx-1.5 text-navy-foreground/40">|</span> जिला प्रशासन, सीवान
          </p>
          <div className="flex items-center gap-3">
            <a href="#main-content" className="hidden text-navy-foreground/80 underline-offset-2 hover:underline sm:inline">
              {t("Skip to main content")}</a>
            <LanguageSwitch />
            <TextSize />
            <ThemeToggle className="size-7 text-navy-foreground hover:bg-navy-foreground/15 hover:text-navy-foreground" />
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b bg-card lg:static">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6 lg:py-4">
          <Link to="/" className="min-w-0" aria-label={t("Siwan Grievance Management System home")}>
            <Logo size="lg" />
          </Link>
          <div className="flex items-center gap-1">
            <AccountButton className="hidden sm:inline-flex" />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Open menu")}>
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetTitle className="px-1">{t("Menu")}</SheetTitle>
                <nav className="mt-4 flex flex-col gap-1" aria-label={t("Mobile")}>
                  {NAV.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      activeOptions={{ exact: true }}
                      onClick={() => setOpen(false)}
                      className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent data-[status=active]:bg-accent data-[status=active]:text-royal"
                    >
                      {t(n.label)}
                    </Link>
                  ))}
                </nav>
                <div className="mt-6 px-1" onClick={() => setOpen(false)}>
                  <AccountButton className="w-full" />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <nav className="sticky top-0 z-40 hidden bg-navy text-navy-foreground shadow-card lg:block" aria-label={t("Main")}>
        <div className="mx-auto flex max-w-7xl items-stretch px-6">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="border-b-[3px] border-transparent px-4 py-3 text-sm font-medium text-navy-foreground/80 transition-colors hover:bg-navy-foreground/10 hover:text-navy-foreground data-[status=active]:border-saffron data-[status=active]:bg-navy-foreground/10 data-[status=active]:text-navy-foreground"
            >
              {t(n.label)}
            </Link>
          ))}
        </div>
      </nav>

      <main id="main-content" className="flex-1">{children}</main>

      <div className="tricolor h-1.5" />
      <footer className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-sm text-sm text-white/70">
              {t("One place for citizens of all 19 blocks of Siwan district to register a complaint with a government department and follow it until it is resolved.")}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50">{t("Citizen services")}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/portal" className="text-white/80 hover:text-white">{t("Register a complaint")}</Link></li>
              <li><Link to="/track" className="text-white/80 hover:text-white">{t("Track your complaint")}</Link></li>
              <li><Link to="/departments" className="text-white/80 hover:text-white">{t("Department directory")}</Link></li>
              <li><Link to="/how-it-works" className="text-white/80 hover:text-white">{t("How it works and FAQ")}</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50">{t("Portal")}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="text-white/80 hover:text-white">{t("About the portal")}</Link></li>
              <li><Link to="/contact" className="text-white/80 hover:text-white">{t("Contact and helpline")}</Link></li>
              <li>
                {user ? (
                  <Link to="/portal" className="text-white/80 hover:text-white">{t("My dashboard")}</Link>
                ) : (
                  <Link to="/login" className="text-white/80 hover:text-white">{t("Official login")}</Link>
                )}
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/50 sm:px-6">
            © {new Date().getFullYear()} {t("Siwan Grievance Management System. Block boundaries are shown for reference only.")}</p>
        </div>
      </footer>
    </div>
  );
}

export function PageHero({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <section className="hero-surface relative overflow-hidden text-white">
      <Wheel className="pointer-events-none absolute -right-24 -top-24 size-[26rem] text-white/8" />
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">{t(eyebrow)}</p>
        <h1 className="mt-3 max-w-3xl text-3xl font-semibold sm:text-4xl">{t(title)}</h1>
        <p className="mt-4 max-w-2xl text-base text-white/75">{t(text)}</p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function SignedOutCta() {
  const { t } = useLanguage();
  const { user } = useSessionUser();
  if (user) {
    return (
      <Button asChild variant="saffron" size="lg">
        <Link to="/portal">{t("Go to my dashboard")}</Link>
      </Button>
    );
  }
  return <SignIn variant="saffron" size="lg">{t("Sign in to register a complaint")}</SignIn>;
}
