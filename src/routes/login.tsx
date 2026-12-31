import { LanguageSwitch, useLanguage } from "@/lib/language";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, LayoutDashboard, ShieldCheck, UserRound } from "lucide-react";
import { z } from "zod";

import { SignIn, SignOut, SignUp } from "@/components/auth-controls";
import { Logo } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useSessionUser } from "@/lib/data";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ error: z.string().optional(), error_description: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Login / Register — Siwan Grievance Management System" },
      { name: "description", content: "Sign in as a citizen or government official to register, track and manage grievances." },
      { property: "og:title", content: "Login / Register" },
      { property: "og:description", content: "Sign in to the Siwan Grievance Management System." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const { t } = useLanguage();
  const { error, error_description } = Route.useSearch();
  const { user } = useSessionUser();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="hero-surface hidden flex-col justify-between p-10 text-white lg:flex">
        <Link to="/">
          <Logo tone="light" />
        </Link>
        <div>
          <h2 className="max-w-md text-3xl font-semibold leading-tight">{t("One sign-in. The right dashboard for your role.")}</h2>
          <ul className="mt-8 space-y-4 text-sm text-white/80">
            <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <UserRound className="size-5 text-saffron" />
              <span><b className="text-white">{t("Citizens")}</b> {t("register complaints, track progress and give feedback.")}</span>
            </li>
            <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <Building2 className="size-5 text-saffron" />
              <span><b className="text-white">{t("Officials")}</b> {t("— District Magistrates, Heads of Department and Officers — sign in with the email registered by the Super Admin.")}</span>
            </li>
            <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <ShieldCheck className="size-5 text-saffron" />
              <span>{t("Each official sees only the complaints of their own district, department or assignments.")}</span>
            </li>
          </ul>
        </div>
        <p className="text-xs text-white/50">{t("Siwan Grievance Management System")}</p>
      </aside>
      <main className="flex items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex justify-end"><LanguageSwitch /></div>
          <Link to="/" className="lg:hidden">
            <Logo />
          </Link>
          <h1 className="mt-8 text-2xl font-semibold lg:mt-0">{t(user ? "You are signed in" : "Login / Register")}</h1>
          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <p className="font-medium">{t("Sign-in did not complete.")}</p>
              {error_description && <p className="mt-1">{error_description}</p>}
              <p className="mt-1">{t("Please try again.")}</p>
            </div>
          )}
          {user ? (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">{t("Signed in as ")}{user.name ?? user.email ?? "your account"}.</p>
              <div className="mt-6 flex flex-col gap-3">
                <Button asChild variant="royal" size="lg">
                  <Link to="/portal">
                    <LayoutDashboard className="size-4" /> {t("Open my dashboard")}</Link>
                </Button>
                <SignOut variant="outline" className="w-full" />
              </div>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("Sign in with your email or Google account. New here? Create an account to register your first complaint.")}</p>
              <div className="mt-6 flex flex-col gap-3">
                <SignIn variant="royal" size="lg" className="w-full">
                  {t("Sign in")}</SignIn>
                <SignUp variant="outline" size="lg" className="w-full">
                  {t("Create citizen account")}</SignUp>
              </div>
              <p className="mt-6 text-xs text-muted-foreground">
                {t("Government officials: use the email address your account was created with. Your dashboard opens automatically after sign-in.")}</p>
            </>
          )}
          <Link to="/" className="mt-8 inline-block text-sm font-medium text-royal hover:underline">
            {t("← Back to home")}</Link>
        </div>
      </main>
    </div>
  );
}
