// Client-side data access. Reads run as the signed-in user, so the database's
// access rules decide which complaints each role can see.
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

import type { Role } from "./domain";
import { getMe, getPublicData } from "./portal.functions";

export type Grievance = Database["public"]["Tables"]["grievances"]["Row"];
export type Official = Database["public"]["Tables"]["officials"]["Row"];
export type Me = Awaited<ReturnType<typeof getMe>>;
export type PublicData = Awaited<ReturnType<typeof getPublicData>>;

export const publicDataQuery = queryOptions({
  queryKey: ["public-data"],
  queryFn: () => getPublicData(),
  staleTime: 60_000,
});

export function useSessionUser() {
  const { data, isPending } = lovable.auth.useSession();
  return { user: data?.user ?? null, isPending };
}

export function useMe() {
  const { user } = useSessionUser();
  return useQuery({
    queryKey: ["me", user?.id ?? null],
    queryFn: () => getMe(),
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useReference() {
  const { data } = useQuery(publicDataQuery);
  return useMemo(() => {
    const districts = data?.districts ?? [];
    const departments = data?.departments ?? [];
    const blocks = data?.blocks ?? [];
    const d = new Map(districts.map((x) => [x.id, x.name]));
    const p = new Map(departments.map((x) => [x.id, x.name]));
    const b = new Map(blocks.map((x) => [x.id, x.name]));
    return {
      ready: !!data,
      districts,
      departments,
      blocks,
      stats: data?.stats ?? null,
      districtName: (id: string | null | undefined) => (id ? (d.get(id) ?? id) : "—"),
      departmentName: (id: string | null | undefined) => (id ? (p.get(id) ?? id) : "—"),
      blockName: (id: string | null | undefined) => (id ? (b.get(id) ?? "—") : "—"),
    };
  }, [data]);
}

/** The portal a signed-in person lands on. */
export function homeRole(me: Me | undefined): Role {
  return (me?.official?.role as Role | undefined) ?? "citizen";
}

export type ListFilter = {
  q?: string | undefined;
  status?: string[] | undefined;
  stage?: string[] | undefined;
  district?: string | undefined;
  department?: string | undefined;
  citizenId?: string | undefined;
  officerId?: string | undefined;
  overdue?: boolean | undefined;
  escalations?: boolean | undefined;
  open?: boolean | undefined;
  since?: string | undefined;
};

export const LIST_COLUMNS =
  "id, code, subject, category, citizen_name, district_id, block_id, department_id, priority, status, stage, deadline, created_at, officer_id, escalated_to, resolved_at, rating" as const;
export type GrievanceRow = Pick<
  Grievance,
  | "id" | "code" | "subject" | "category" | "citizen_name" | "district_id" | "block_id" | "department_id" | "priority"
  | "status" | "stage" | "deadline" | "created_at" | "officer_id" | "escalated_to" | "resolved_at" | "rating"
>;

function build(filter: ListFilter, withCount: boolean) {
  let query = supabase.from("grievances").select(LIST_COLUMNS, withCount ? { count: "exact" } : {});
  const nowIso = new Date().toISOString();
  if (filter.status?.length) query = query.in("status", filter.status);
  if (filter.stage?.length) query = query.in("stage", filter.stage);
  if (filter.district) query = query.eq("district_id", filter.district);
  if (filter.department) query = query.eq("department_id", filter.department);
  if (filter.citizenId) query = query.eq("citizen_id", filter.citizenId);
  if (filter.officerId) query = query.eq("officer_id", filter.officerId);
  if (filter.since) query = query.gte("created_at", filter.since);
  if (filter.open) query = query.not("status", "in", "(Resolved,Rejected)");
  if (filter.overdue) query = query.lt("deadline", nowIso).not("status", "in", "(Resolved,Rejected)");
  if (filter.escalations) {
    query = query.or(`status.eq.Escalated,and(deadline.lt.${nowIso},status.not.in.(Resolved,Rejected))`);
  }
  const q = filter.q?.replace(/[%,()*\\"']/g, " ").trim();
  if (q) query = query.or(`code.ilike.%${q}%,subject.ilike.%${q}%,citizen_name.ilike.%${q}%`);
  return query.order("created_at", { ascending: false }).order("id");
}

export async function fetchGrievancePage(filter: ListFilter, page: number, pageSize: number) {
  const from = (page - 1) * pageSize;
  const { data, count, error } = await build(filter, true).range(from, from + pageSize - 1);
  if (error) throw new Error("The complaints could not be loaded.");
  return { rows: data as GrievanceRow[], total: count ?? 0 };
}

/** Every matching complaint, read page by page (for exports). */
export async function fetchAllGrievances(filter: ListFilter): Promise<GrievanceRow[]> {
  const rows: GrievanceRow[] = [];
  for (let from = 0; ; ) {
    const { data, error } = await build(filter, false).range(from, from + 999);
    if (error) throw new Error("The complaints could not be loaded.");
    rows.push(...(data as GrievanceRow[]));
    if (data.length === 0 || rows.length >= 20_000) break;
    from += data.length;
    if (data.length < 1000) break;
  }
  return rows;
}

export type Bucket = { id: string; total: number; open: number; resolved: number; overdue: number };
export type Summary = {
  total: number;
  overdue: number;
  avg_resolution_days: number | null;
  avg_rating: number | null;
  by_status: Record<string, number>;
  by_district: Bucket[];
  by_department: Bucket[];
  by_block: Bucket[];
  by_officer: Bucket[];
  by_category: Bucket[];
  by_month: { month: string; total: number; resolved: number }[];
};

export async function fetchSummary(since: string | null): Promise<Summary> {
  const { data, error } = await supabase.rpc("dashboard_summary", since ? { _since: since } : {});
  if (error) throw new Error("The dashboard figures could not be loaded.");
  return data as unknown as Summary;
}

export function summarize(rows: Pick<GrievanceRow, "status" | "deadline">[]) {
  const by: Record<string, number> = {};
  let overdue = 0;
  const now = Date.now();
  for (const r of rows) {
    by[r.status] = (by[r.status] ?? 0) + 1;
    if (r.status !== "Resolved" && r.status !== "Rejected" && new Date(r.deadline).getTime() < now) overdue++;
  }
  return { total: rows.length, overdue, by_status: by };
}

export const countOf = (s: { by_status: Record<string, number> } | undefined, ...statuses: string[]) =>
  statuses.reduce((n, k) => n + (s?.by_status[k] ?? 0), 0);

export async function fetchOfficials() {
  const { data, error } = await supabase
    .from("officials")
    .select("id, email, full_name, designation, role, district_id, department_id, user_id, active, created_at")
    .order("full_name")
    .range(0, 4999);
  if (error) throw new Error("The officials could not be loaded.");
  return data;
}
export type OfficialRow = Awaited<ReturnType<typeof fetchOfficials>>[number];

export function useOfficials(enabled: boolean) {
  const { user } = useSessionUser();
  return useQuery({ queryKey: ["officials"], queryFn: fetchOfficials, enabled: enabled && !!user, staleTime: 30_000 });
}

export const RANGES = { all: "All time", today: "Today", week: "This week", month: "This month", year: "This year" } as const;
export type RangeKey = keyof typeof RANGES;
export function rangeStart(key: RangeKey): string | null {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (key === "all") return null;
  if (key === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (key === "month") d.setDate(1);
  if (key === "year") d.setMonth(0, 1);
  return d.toISOString();
}
