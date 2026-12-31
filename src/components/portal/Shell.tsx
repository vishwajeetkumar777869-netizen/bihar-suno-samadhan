import { LanguageSwitch, useLanguage } from "@/lib/language";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useMatches, useNavigate } from "@tanstack/react-router";
import { Bell, ChevronRight, Home, LogOut, Menu, Search, ShieldAlert, UserRound } from "lucide-react";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { ManageAccount, SignOut } from "@/components/auth-controls";
import { ErrorBlock, LoadingBlock, Logo, ThemeToggle } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { homeRole, publicDataQuery, useMe, useReference, useSessionUser, type ListFilter, type Me } from "@/lib/data";
import { ROLE_LABEL, type Role } from "@/lib/domain";
import { LIST_SECTION, SECTIONS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { Actor } from "@/lib/workflow";

type PortalContext = { role: Role; me: Me; scope: ListFilter; actor: Actor };
const Ctx = createContext<PortalContext | null>(null);

export function usePortal(): PortalContext {
  const value = useContext(Ctx);
  if (!value) throw new Error("usePortal must be used inside the portal");
  return value;
}

function scopeFor(role: Role, me: Me): ListFilter {
  const o = me.official;
  if (role === "citizen") return { citizenId: me.userId };
  if (role === "dm") return { district: o?.district_id ?? "-" };
  if (role === "head") return { district: o?.district_id ?? "-", department: o?.department_id ?? "-" };
  if (role === "officer") return { officerId: o?.id ?? "00000000-0000-0000-0000-000000000000" };
  return {};
}

function actorFor(role: Role, me: Me): Actor {
  const o = me.official;
  if (role === "citizen" || !o) return { kind: "citizen", userId: me.userId, name: me.profile.full_name || "Citizen" };
  return { kind: o.role, userId: me.userId, name: o.full_name, officialId: o.id, districtId: o.district_id, departmentId: o.department_id };
}

function SidebarNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const { t } = useLanguage();
  const groups: { name: string; items: (typeof SECTIONS)[Role] }[] = [];
  for (const s of SECTIONS[role]) {
    const name = s.group ?? "";
    const last = groups[groups.length - 1];
    if (last && last.name === name) last.items.push(s);
    else groups.push({ name, items: [s] });
  }
  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4" aria-label={t("Dashboard")}>
      {groups.map((g) => (
        <div key={g.name || "main"}>
          {g.name && <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{t(g.name)}</p>}
          <ul className="space-y-0.5">
            {g.items.map((s) => (
              <li key={s.key}>
                <Link
                  to="/portal/$role/$section"
                  params={{ role, section: s.key }}
                  {...(onNavigate ? { onClick: onNavigate } : {})}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:font-medium data-[status=active]:text-sidebar-primary-foreground"
                >
                  <s.icon className="size-4" />
                  <span className="truncate">{t(s.label)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Sidebar({ role, me, onNavigate }: { role: Role; me: Me; onNavigate?: () => void }) {
  const { t } = useLanguage();
  const ref = useReference();
  const o = me.official;
  const where =
    role === "citizen" || !o
      ? "Citizen Portal"
      : role === "admin"
        ? "Siwan district"
        : [ref.districtName(o.district_id), o.department_id ? ref.departmentName(o.department_id) : null].filter(Boolean).join(" · ");
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="tricolor h-1" />
      <Link to="/" className="block border-b border-sidebar-border px-4 py-4" {...(onNavigate ? { onClick: onNavigate } : {})}>
        <Logo tone="light" />
      </Link>
      <div className="border-b border-sidebar-border px-5 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-saffron">{t(ROLE_LABEL[role])}</p>
        <p className="mt-0.5 truncate text-sm font-medium text-white">{t(where)}</p>
      </div>
      <SidebarNav role={role} {...(onNavigate ? { onNavigate } : {})} />
      <div className="border-t border-sidebar-border p-3">
        <SignOut variant="ghost" className="w-full justify-start gap-3 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white">
          <LogOut className="size-4" /> {t("Logout")}</SignOut>
      </div>
    </div>
  );
}

function Breadcrumbs({ role }: { role: Role }) {
  const { t } = useLanguage();
  const matches = useMatches();
  const leaf = matches[matches.length - 1];
  const params = (leaf?.params ?? {}) as Record<string, string | undefined>;
  const section = params["section"];
  const current = section ? SECTIONS[role].find((s) => s.key === section)?.label : params["id"] ? "Complaint details" : undefined;
  return (
    <nav aria-label={t("Breadcrumb")} className="hidden min-w-0 items-center gap-1.5 text-sm text-muted-foreground md:flex">
      <Link to="/portal/$role/$section" params={{ role, section: "overview" }} className="flex items-center gap-1.5 hover:text-foreground">
        <Home className="size-3.5" /> {t(ROLE_LABEL[role])}
      </Link>
      {params["id"] && (
        <>
          <ChevronRight className="size-3.5" />
          <Link to="/portal/$role/$section" params={{ role, section: LIST_SECTION[role] }} className="hover:text-foreground">
            {t("Complaints")}</Link>
        </>
      )}
      {current && (
        <>
          <ChevronRight className="size-3.5" />
          <span className="truncate font-medium text-foreground">{t(current)}</span>
        </>
      )}
    </nav>
  );
}

function NotificationBell({ role }: { role: Role }) {
  const { user } = useSessionUser();
  const { data } = useQuery({
    queryKey: ["notifications", "unread", user?.id ?? null],
    queryFn: async () => {
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false).eq("user_id", user?.id ?? "");
      return count ?? 0;
    },
    enabled: !!user,
    refetchInterval: 60_000,
  });
  return (
    <Button asChild variant="ghost" size="icon" className="relative" aria-label={`Notifications${data ? `, ${data} unread` : ""}`}>
      <Link to="/portal/$role/$section" params={{ role, section: "notifications" }}>
        <Bell className="size-4.5" />
        {!!data && (
          <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-destructive-foreground">
            {data > 99 ? "99+" : data}
          </span>
        )}
      </Link>
    </Button>
  );
}

export function PortalShell({ role, children }: { role: Role; children: ReactNode }) {
  const { t } = useLanguage();
  const me = useMe();
  const { user } = useSessionUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    void queryClient.prefetchQuery(publicDataQuery);
  }, [queryClient]);

  if (me.isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-24">
        <ErrorBlock message="Your account could not be loaded." onRetry={() => void me.refetch()} />
      </div>
    );
  }
  if (!me.data) return <div className="min-h-screen bg-background"><LoadingBlock label="Opening your dashboard…" /></div>;

  const mine = homeRole(me.data);
  if (role !== "citizen" && mine !== role) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-md rounded-xl border bg-card p-8 text-center shadow-card">
          <ShieldAlert className="mx-auto size-10 text-st-rejected" />
          <h1 className="mt-4 text-xl font-semibold">{t("You do not have access to this dashboard")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("The ")}{t(ROLE_LABEL[role])} {t("dashboard is available only to accounts given that role by the Super Admin.")}</p>
          <Button asChild variant="royal" className="mt-6">
            <Link to="/portal/$role/$section" params={{ role: mine, section: "overview" }}>
              {t("Open my ")}{ROLE_LABEL[mine]} {t("dashboard")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const value: PortalContext = { role, me: me.data, scope: scopeFor(role, me.data), actor: actorFor(role, me.data) };
  const displayName = me.data.official?.full_name || me.data.profile.full_name || user?.name || user?.email || "Account";
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    void navigate({ to: "/portal/$role/$section", params: { role, section: LIST_SECTION[role] }, search: { q } });
    setSearch("");
  };

  return (
    <Ctx.Provider value={value}>
      <div className="min-h-screen bg-background lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="no-print sticky top-0 hidden h-screen lg:block">
          <Sidebar role={role} me={me.data} />
        </aside>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-72 border-0 p-0 [&>button]:text-white">
            <SheetTitle className="sr-only">{t("Dashboard menu")}</SheetTitle>
            <Sidebar role={role} me={me.data} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="min-w-0">
          <header className="no-print sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b bg-card/95 px-3 py-2.5 backdrop-blur-sm sm:px-6">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label={t("Open menu")}>
              <Menu className="size-5" />
            </Button>
            <div className="hidden lg:block" />
            <div className="flex min-w-0 items-center gap-4">
              <Breadcrumbs role={role} />
              <form onSubmit={onSearch} className="relative ml-auto w-full max-w-xs">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search by Grievance ID")} aria-label={t("Search complaints by ID")} className="h-9 pl-8" />
              </form>
            </div>
            <div className="flex items-center gap-0.5">
              <LanguageSwitch />
              <NotificationBell role={role} />
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2" aria-label={t("Account menu")}>
                    {user?.image ? (
                      <img src={user.image} alt="" className="size-7 rounded-full object-cover" />
                    ) : (
                      <span className="grid size-7 place-items-center rounded-full bg-navy text-xs font-semibold text-navy-foreground">
                        {displayName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{displayName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>
                    <span className="block truncate">{displayName}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">{me.data.email}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/portal/$role/$section" params={{ role, section: "profile" }}>
                      <UserRound className="size-4" /> {t("Profile")}</Link>
                  </DropdownMenuItem>
                  {mine !== "citizen" && (
                    <DropdownMenuItem asChild>
                      <Link to="/portal/$role/$section" params={{ role: role === "citizen" ? mine : "citizen", section: "overview" }}>
                        <Home className="size-4" /> {role === "citizen" ? `${ROLE_LABEL[mine]} dashboard` : "Citizen portal"}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <div className="flex flex-col gap-1.5 p-1.5">
                    <ManageAccount size="sm" className="w-full" />
                    <SignOut size="sm" variant="outline" className="w-full" />
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className={cn("mx-auto w-full max-w-[1500px] px-3 py-5 sm:px-6 sm:py-7")}>{children}</main>
        </div>
      </div>
    </Ctx.Provider>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: string | undefined; actions?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold sm:text-2xl">{t(title)}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{t(description)}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
