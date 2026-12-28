export const STATUSES = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Awaiting Verification",
  "Resolved",
  "Rejected",
  "Escalated",
  "Reopened",
] as const;
export type Status = (typeof STATUSES)[number];

export const STAGES = ["admin", "dm", "head", "officer", "head_verify", "dm_review", "closed"] as const;
export type Stage = (typeof STAGES)[number];

export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const ROLES = ["citizen", "admin", "dm", "head", "officer"] as const;
export type Role = (typeof ROLES)[number];
export type OfficialRole = Exclude<Role, "citizen">;

export const ROLE_LABEL: Record<Role, string> = {
  citizen: "Citizen",
  admin: "Super Admin",
  dm: "District Magistrate",
  head: "Head of Department",
  officer: "Department Officer",
};

export const STAGE_LABEL: Record<Stage, string> = {
  admin: "With Administration",
  dm: "With District Magistrate",
  head: "With Head of Department",
  officer: "With Department Officer",
  head_verify: "Verification by Head of Department",
  dm_review: "Final review by District Magistrate",
  closed: "Closed",
};

/** Tailwind classes per status; listed in full so the build keeps them. */
export const STATUS_CLASS: Record<Status, string> = {
  Submitted: "bg-st-submitted/12 text-st-submitted border-st-submitted/25",
  "Under Review": "bg-st-review/12 text-st-review border-st-review/25",
  Assigned: "bg-st-assigned/12 text-st-assigned border-st-assigned/25",
  "In Progress": "bg-st-progress/14 text-st-progress border-st-progress/30",
  "Awaiting Verification": "bg-st-awaiting/16 text-st-awaiting border-st-awaiting/35",
  Resolved: "bg-st-resolved/12 text-st-resolved border-st-resolved/25",
  Rejected: "bg-st-rejected/12 text-st-rejected border-st-rejected/25",
  Escalated: "bg-st-escalated/14 text-st-escalated border-st-escalated/30",
  Reopened: "bg-st-reopened/12 text-st-reopened border-st-reopened/25",
};

export const STATUS_VAR: Record<Status, string> = {
  Submitted: "var(--st-submitted)",
  "Under Review": "var(--st-review)",
  Assigned: "var(--st-assigned)",
  "In Progress": "var(--st-progress)",
  "Awaiting Verification": "var(--st-awaiting)",
  Resolved: "var(--st-resolved)",
  Rejected: "var(--st-rejected)",
  Escalated: "var(--st-escalated)",
  Reopened: "var(--st-reopened)",
};

export function isStatus(v: string): v is Status {
  return (STATUSES as readonly string[]).includes(v);
}
export function isRole(v: string): v is Role {
  return (ROLES as readonly string[]).includes(v);
}

export const CLOSED_STATUSES: Status[] = ["Resolved", "Rejected"];

export function isOverdue(g: { status: string; deadline: string }, now: number = Date.now()): boolean {
  return g.status !== "Resolved" && g.status !== "Rejected" && new Date(g.deadline).getTime() < now;
}

/** Who an overdue complaint is automatically raised to, by how late it is. */
export function escalationLevel(g: { status: string; deadline: string }, now: number = Date.now()) {
  if (!isOverdue(g, now)) return null;
  const days = Math.floor((now - new Date(g.deadline).getTime()) / 86_400_000);
  if (days >= 7) return { days, to: "Super Admin" as const };
  if (days >= 3) return { days, to: "District Magistrate" as const };
  return { days, to: "Head of Department" as const };
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
