import {
  AlertTriangle, BarChart3, Bell, Building2, CheckCircle2, ClipboardCheck, ClipboardList, FilePlus2, FileText, Hourglass, Inbox,
  LayoutDashboard, Loader, Map, MapPin, Settings, ShieldCheck, UserCog, UserRound, Users, type LucideIcon,
} from "lucide-react";

import type { ListFilter } from "./data";
import type { OfficialRole, Role } from "./domain";

export type View =
  | "overview" | "list" | "new" | "districts" | "departments" | "blocks" | "officials" | "citizens"
  | "perf-department" | "perf-block" | "perf-officer" | "reports" | "notifications" | "profile" | "atr";

export type Section = {
  key: string;
  label: string;
  icon: LucideIcon;
  view: View;
  group?: string;
  filter?: ListFilter;
  officialRole?: OfficialRole;
  description?: string;
};

const common: Section[] = [
  { key: "notifications", label: "Notifications", icon: Bell, view: "notifications", group: "Account" },
];

export const SECTIONS: Record<Role, Section[]> = {
  citizen: [
    { key: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
    { key: "new", label: "Submit Grievance", icon: FilePlus2, view: "new", description: "Register a new complaint with a government department." },
    { key: "history", label: "My Complaints", icon: ClipboardList, view: "list", description: "Every complaint you have registered." },
    ...common,
    { key: "profile", label: "Profile", icon: UserRound, view: "profile", group: "Account" },
  ],
  admin: [
    { key: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
    { key: "grievances", label: "All Grievances", icon: ClipboardList, view: "list", group: "Grievances", description: "Complaints from across Siwan district." },
    { key: "new", label: "New Complaints", icon: Inbox, view: "list", group: "Grievances", filter: { stage: ["admin"] }, description: "Newly submitted complaints waiting to be forwarded to a District Magistrate." },
    { key: "escalations", label: "Escalation Management", icon: AlertTriangle, view: "list", group: "Grievances", filter: { escalations: true }, description: "Escalated complaints and complaints that have crossed their deadline." },
    { key: "districts", label: "District Management", icon: Map, view: "districts", group: "Management" },
    { key: "departments", label: "Department Management", icon: Building2, view: "departments", group: "Management" },
    { key: "blocks", label: "Block Management", icon: MapPin, view: "blocks", group: "Management" },
    { key: "users", label: "User Management", icon: Users, view: "citizens", group: "People", description: "Citizens registered on the portal." },
    { key: "dms", label: "DM Management", icon: ShieldCheck, view: "officials", officialRole: "dm", group: "People", description: "District Magistrate accounts, one per district." },
    { key: "heads", label: "Department Heads", icon: UserCog, view: "officials", officialRole: "head", group: "People", description: "Heads of Department for each district." },
    { key: "officers", label: "Officer Management", icon: Users, view: "officials", officialRole: "officer", group: "People", description: "Department officers who work on complaints." },
    { key: "admins", label: "Administrators", icon: ShieldCheck, view: "officials", officialRole: "admin", group: "People", description: "People with Super Admin access." },
    { key: "reports", label: "Reports & Analytics", icon: BarChart3, view: "reports", group: "Insights" },
    ...common,
    { key: "profile", label: "Settings", icon: Settings, view: "profile", group: "Account" },
  ],
  dm: [
    { key: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
    { key: "grievances", label: "All District Complaints", icon: ClipboardList, view: "list", group: "Complaints" },
    { key: "new", label: "New Complaints", icon: Inbox, view: "list", group: "Complaints", filter: { stage: ["dm"] }, description: "Complaints waiting for you to assign a department." },
    { key: "pending", label: "Pending Complaints", icon: Hourglass, view: "list", group: "Complaints", filter: { open: true }, description: "Complaints not yet resolved." },
    { key: "in-progress", label: "In Progress", icon: Loader, view: "list", group: "Complaints", filter: { status: ["In Progress"] } },
    { key: "review", label: "Resolution Review", icon: ClipboardCheck, view: "list", group: "Complaints", filter: { stage: ["dm_review"] }, description: "Verified Action Taken Reports waiting for your final review." },
    { key: "resolved", label: "Resolved Complaints", icon: CheckCircle2, view: "list", group: "Complaints", filter: { status: ["Resolved"] } },
    { key: "overdue", label: "Overdue Complaints", icon: AlertTriangle, view: "list", group: "Complaints", filter: { overdue: true }, description: "Complaints past their resolution deadline." },
    { key: "escalated", label: "Escalated Complaints", icon: AlertTriangle, view: "list", group: "Monitoring", filter: { escalations: true }, description: "Escalated complaints and complaints raised automatically after crossing their deadline." },
    { key: "departments", label: "Department Performance", icon: Building2, view: "perf-department", group: "Monitoring" },
    { key: "blocks", label: "Block-wise Reports", icon: MapPin, view: "perf-block", group: "Monitoring" },
    { key: "reports", label: "Reports & Analytics", icon: BarChart3, view: "reports", group: "Monitoring" },
    ...common,
    { key: "profile", label: "Profile", icon: UserRound, view: "profile", group: "Account" },
  ],
  head: [
    { key: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
    { key: "grievances", label: "All Complaints", icon: ClipboardList, view: "list", group: "Complaints" },
    { key: "new", label: "New Complaints", icon: Inbox, view: "list", group: "Complaints", filter: { stage: ["head"] }, description: "Complaints assigned by the District Magistrate, waiting for an officer." },
    { key: "pending", label: "Pending Complaints", icon: Hourglass, view: "list", group: "Complaints", filter: { open: true } },
    { key: "assigned", label: "Assigned Complaints", icon: ClipboardList, view: "list", group: "Complaints", filter: { stage: ["officer"] }, description: "Complaints currently with your officers." },
    { key: "verification", label: "Resolution Verification", icon: ClipboardCheck, view: "list", group: "Complaints", filter: { stage: ["head_verify"] }, description: "Action Taken Reports waiting for your approval." },
    { key: "escalated", label: "Escalated Complaints", icon: AlertTriangle, view: "list", group: "Monitoring", filter: { escalations: true } },
    { key: "officers", label: "Officer Management", icon: Users, view: "perf-officer", group: "Monitoring" },
    { key: "reports", label: "Performance Reports", icon: BarChart3, view: "reports", group: "Monitoring" },
    ...common,
    { key: "profile", label: "Profile", icon: UserRound, view: "profile", group: "Account" },
  ],
  officer: [
    { key: "overview", label: "Overview", icon: LayoutDashboard, view: "overview" },
    { key: "grievances", label: "My Assigned Complaints", icon: ClipboardList, view: "list", group: "My work" },
    { key: "new", label: "New Tasks", icon: Inbox, view: "list", group: "My work", filter: { stage: ["officer"], status: ["Assigned", "Reopened", "Escalated"] }, description: "Assigned complaints you have not started yet." },
    { key: "in-progress", label: "In Progress", icon: Loader, view: "list", group: "My work", filter: { status: ["In Progress"] } },
    { key: "pending", label: "Pending Action", icon: AlertTriangle, view: "list", group: "My work", filter: { overdue: true }, description: "Your complaints that are past their deadline." },
    { key: "resolved", label: "Resolved Complaints", icon: CheckCircle2, view: "list", group: "My work", filter: { status: ["Resolved"] } },
    { key: "atr", label: "Action Taken Reports", icon: FileText, view: "atr", group: "My work" },
    { key: "reports", label: "My Performance", icon: BarChart3, view: "reports", group: "My work" },
    ...common,
    { key: "profile", label: "Profile", icon: UserRound, view: "profile", group: "Account" },
  ],
};

export const LIST_SECTION: Record<Role, string> = { citizen: "history", admin: "grievances", dm: "grievances", head: "grievances", officer: "grievances" };
