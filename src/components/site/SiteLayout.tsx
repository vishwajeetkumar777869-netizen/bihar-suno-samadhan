import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { SignIn } from "@/components/auth-controls";
import { Logo, ThemeToggle } from "@/components/common";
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
  const { user } = useSessionUser();
  if (user) {
    return (
      <Button asChild variant="royal" {...(className ? { className } : {})}>
        <Link to="/portal">
          <LayoutDashboard className="size-4" /> My Dashboard
        </Link>
      </Button>
    );
  }
  return (
    <Button asChild variant="royal" {...(className ? { className } : {})}>
      <Link to="/login">Login / Register</Link>
    </Button>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useSessionUser();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="tricolor h-1" />
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-sm">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="min-w-0" aria-label="Bihar Grievance Management System home">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <nav className="hidden items-center lg:flex" aria-label="Main">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  activeOptions={{ exact: true }}
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-royal"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <ThemeToggle />
            <AccountButton className="hidden sm:inline-flex" />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetTitle className="px-1">Menu</SheetTitle>
                <nav className="mt-4 flex flex-col gap-1" aria-label="Mobile">
                  {NAV.map((n) => (
                    <Link
                      key={n.to}
                      to={n.to}
                      activeOptions={{ exact: true }}
                      onClick={() => setOpen(false)}
                      className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent data-[status=active]:bg-accent data-[status=active]:text-royal"
                    >
                      {n.label}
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

      <main className="flex-1">{children}</main>

      <footer className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-sm text-sm text-white/70">
              One place for citizens of all 38 districts to register a complaint with a government department and follow it until it is resolved.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50">Citizen services</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/portal" className="text-white/80 hover:text-white">Register a complaint</Link></li>
              <li><Link to="/track" className="text-white/80 hover:text-white">Track your complaint</Link></li>
              <li><Link to="/departments" className="text-white/80 hover:text-white">Department directory</Link></li>
              <li><Link to="/how-it-works" className="text-white/80 hover:text-white">How it works and FAQ</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50">Portal</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="text-white/80 hover:text-white">About the portal</Link></li>
              <li><Link to="/contact" className="text-white/80 hover:text-white">Contact and helpline</Link></li>
              <li>
                {user ? (
                  <Link to="/portal" className="text-white/80 hover:text-white">My dashboard</Link>
                ) : (
                  <Link to="/login" className="text-white/80 hover:text-white">Official login</Link>
                )}
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-white/50 sm:px-6">
            © {new Date().getFullYear()} Bihar Grievance Management System. District boundaries are shown for reference only.
          </p>
        </div>
      </footer>
    </div>
  );
}

export function PageHero({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="hero-surface text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base text-white/75">{text}</p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function SignedOutCta() {
  const { user } = useSessionUser();
  if (user) {
    return (
      <Button asChild variant="saffron" size="lg">
        <Link to="/portal">Go to my dashboard</Link>
      </Button>
    );
  }
  return <SignIn variant="saffron" size="lg">Sign in to register a complaint</SignIn>;
}
