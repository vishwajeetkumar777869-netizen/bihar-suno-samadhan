// The complaint workflow: who may do what at each step, and what each step changes.
// Citizen -> Administration -> DM -> Head of Department -> Officer -> ATR ->
// Head verification -> DM review -> Closed -> Citizen feedback.
import type { OfficialRole, Priority, Stage, Status } from "./domain";

export type Actor =
  | { kind: "citizen"; userId: string; name: string }
  | {
      kind: OfficialRole;
      userId: string;
      name: string;
      officialId: string;
      districtId: string | null;
      departmentId: string | null;
    };

export type WorkflowGrievance = {
  citizen_id: string;
  district_id: string;
  department_id: string;
  status: string;
  stage: string;
  officer_id: string | null;
  rating: number | null;
};

export type Action =
  | { type: "forward"; priority: Priority; note?: string | undefined }
  | { type: "reject"; reason: string }
  | { type: "assign_department"; departmentId: string; note?: string | undefined }
  | { type: "instruct"; note: string }
  | { type: "assign_officer"; officerId: string; deadline: string; note?: string | undefined }
  | { type: "start" }
  | { type: "remark"; note: string }
  | { type: "submit_atr"; description: string; remarks: string; evidenceCount: number }
  | { type: "approve_atr"; note?: string | undefined }
  | { type: "reject_atr"; note: string }
  | { type: "close"; note?: string | undefined }
  | { type: "send_back"; note: string }
  | { type: "escalate"; reason: string }
  | { type: "feedback"; rating: number; comment: string }
  | { type: "reopen"; reason: string };

export type ActionType = Action["type"];
export type Audience = "citizen" | "admin" | "dm" | "head" | "officer";

export type Plan = {
  patch: {
    status?: Status;
    stage?: Stage;
    priority?: Priority;
    department_id?: string;
    dept_assigned_at?: string;
    officer_id?: string | null;
    deadline?: string;
    escalated_to?: "dm" | "admin" | null;
    resolved_at?: string | null;
    rating?: number | null;
    feedback_comment?: string | null;
    feedback_at?: string | null;
  };
  event: { status: Status; title: string; note: string };
  report?: { mode: "create"; description: string; remarks: string } | { mode: "review"; approved: boolean; note: string };
  notify: Audience[];
};

export class WorkflowError extends Error {}

const isClosed = (g: WorkflowGrievance) => g.stage === "closed";

/** Returns why the actor may not perform the action, or null when it is allowed. */
export function denial(actor: Actor, g: WorkflowGrievance, type: ActionType): string | null {
  const inDistrict = actor.kind !== "citizen" && actor.districtId === g.district_id;
  const inDepartment = inDistrict && actor.kind !== "citizen" && actor.departmentId === g.department_id;
  const need = (ok: boolean, why: string) => (ok ? null : why);

  switch (type) {
    case "forward":
      return need(actor.kind === "admin" && g.stage === "admin", "Only the Super Admin can forward a newly submitted complaint.");
    case "reject":
      return need(
        (actor.kind === "admin" && g.stage === "admin") || (actor.kind === "dm" && inDistrict && g.stage === "dm"),
        "A complaint can be rejected only by the authority currently reviewing it.",
      );
    case "assign_department":
      return need(
        actor.kind === "dm" && inDistrict && (g.stage === "dm" || g.stage === "head" || g.stage === "officer"),
        "Only the District Magistrate of this district can assign or transfer the complaint to a department.",
      );
    case "instruct":
      return need(actor.kind === "dm" && inDistrict && !isClosed(g), "Only the District Magistrate of this district can send instructions.");
    case "assign_officer":
      return need(
        actor.kind === "head" && inDepartment && (g.stage === "head" || g.stage === "officer"),
        "Only the Head of this department can assign the complaint to an officer.",
      );
    case "start":
      return need(
        actor.kind === "officer" && g.officer_id === actor.officialId && g.stage === "officer" && g.status !== "In Progress",
        "Only the assigned officer can start work on this complaint.",
      );
    case "remark":
      return need(
        actor.kind === "officer" && g.officer_id === actor.officialId && g.stage === "officer",
        "Only the assigned officer can add remarks.",
      );
    case "submit_atr":
      return need(
        actor.kind === "officer" && g.officer_id === actor.officialId && g.stage === "officer" && g.status === "In Progress",
        "The assigned officer can submit an Action Taken Report once work is in progress.",
      );
    case "approve_atr":
    case "reject_atr":
      return need(
        actor.kind === "head" && inDepartment && g.stage === "head_verify",
        "Only the Head of this department can verify the Action Taken Report.",
      );
    case "close":
    case "send_back":
      return need(
        actor.kind === "dm" && inDistrict && g.stage === "dm_review",
        "Only the District Magistrate can complete the final review.",
      );
    case "escalate":
      if (g.status === "Escalated") return "This complaint is already escalated.";
      return need(
        (actor.kind === "head" && inDepartment && ["head", "officer", "head_verify"].includes(g.stage)) ||
          (actor.kind === "dm" && inDistrict && !isClosed(g)),
        "Only the Head of Department or District Magistrate handling this complaint can escalate it.",
      );
    case "feedback":
      return need(
        actor.userId === g.citizen_id && g.status === "Resolved" && g.rating === null,
        "Feedback can be given once, by the citizen, after the complaint is resolved.",
      );
    case "reopen":
      return need(
        actor.userId === g.citizen_id && g.status === "Resolved",
        "Only the citizen can reopen a resolved complaint.",
      );
  }
}

const ALL_ACTIONS: ActionType[] = [
  "forward", "assign_department", "assign_officer", "start", "submit_atr", "approve_atr", "reject_atr",
  "close", "send_back", "remark", "instruct", "escalate", "reject", "feedback", "reopen",
];

export function availableActions(actor: Actor, g: WorkflowGrievance): ActionType[] {
  return ALL_ACTIONS.filter((t) => denial(actor, g, t) === null);
}

function required(value: string, label: string): string {
  const v = value.trim();
  if (!v) throw new WorkflowError(`${label} is required.`);
  return v;
}

/** Works out what an action changes. Throws WorkflowError when it is not allowed. */
export function planAction(actor: Actor, g: WorkflowGrievance, action: Action, now: Date = new Date()): Plan {
  const why = denial(actor, g, action.type);
  if (why) throw new WorkflowError(why);
  const iso = now.toISOString();
  const current = g.status as Status;

  switch (action.type) {
    case "forward":
      return {
        patch: { status: "Under Review", stage: "dm", priority: action.priority },
        event: { status: "Under Review", title: "Received by Administration", note: action.note?.trim() || "Forwarded to the District Magistrate for review." },
        notify: ["citizen", "dm"],
      };
    case "reject":
      return {
        patch: { status: "Rejected", stage: "closed" },
        event: { status: "Rejected", title: "Complaint rejected", note: required(action.reason, "A reason") },
        notify: ["citizen"],
      };
    case "assign_department":
      return {
        patch: { status: "Assigned", stage: "head", department_id: action.departmentId, dept_assigned_at: iso, officer_id: null, escalated_to: null },
        event: {
          status: "Assigned",
          title: g.stage === "dm" ? "Assigned to department" : "Transferred to department",
          note: action.note?.trim() || "",
        },
        notify: ["citizen", "head"],
      };
    case "instruct":
      return {
        patch: {},
        event: { status: current, title: "Instruction from District Magistrate", note: required(action.note, "An instruction") },
        notify: ["head", "officer"],
      };
    case "assign_officer": {
      if (new Date(action.deadline).getTime() <= now.getTime()) throw new WorkflowError("The resolution deadline must be in the future.");
      return {
        patch: { status: "Assigned", stage: "officer", officer_id: action.officerId, deadline: new Date(action.deadline).toISOString() },
        event: { status: "Assigned", title: g.stage === "officer" ? "Reassigned to officer" : "Assigned to officer", note: action.note?.trim() || "" },
        notify: ["citizen", "officer"],
      };
    }
    case "start":
      return {
        patch: { status: "In Progress" },
        event: { status: "In Progress", title: "Work started", note: "The assigned officer has started work on the complaint." },
        notify: ["citizen"],
      };
    case "remark":
      return {
        patch: {},
        event: { status: current, title: "Officer remark", note: required(action.note, "A remark") },
        notify: ["head"],
      };
    case "submit_atr": {
      const description = required(action.description, "A description of the action taken");
      if (action.evidenceCount < 1) throw new WorkflowError("Upload at least one photograph or document as proof of action.");
      return {
        patch: { status: "Awaiting Verification", stage: "head_verify" },
        event: { status: "Awaiting Verification", title: "Action Taken Report submitted", note: description },
        report: { mode: "create", description, remarks: action.remarks.trim() },
        notify: ["citizen", "head"],
      };
    }
    case "approve_atr":
      return {
        patch: { stage: "dm_review", status: "Awaiting Verification" },
        event: { status: "Awaiting Verification", title: "Verified by Head of Department", note: action.note?.trim() || "Sent to the District Magistrate for final review." },
        report: { mode: "review", approved: true, note: action.note?.trim() || "" },
        notify: ["dm", "officer"],
      };
    case "reject_atr": {
      const note = required(action.note, "A reason");
      return {
        patch: { stage: "officer", status: "In Progress" },
        event: { status: "In Progress", title: "Action Taken Report returned", note },
        report: { mode: "review", approved: false, note },
        notify: ["officer"],
      };
    }
    case "close":
      return {
        patch: { status: "Resolved", stage: "closed", resolved_at: iso, escalated_to: null },
        event: { status: "Resolved", title: "Complaint resolved and closed", note: action.note?.trim() || "Resolution approved by the District Magistrate." },
        notify: ["citizen", "head", "officer"],
      };
    case "send_back":
      return {
        patch: { status: "In Progress", stage: "officer" },
        event: { status: "In Progress", title: "Sent back by District Magistrate", note: required(action.note, "A reason") },
        notify: ["head", "officer"],
      };
    case "escalate":
      return {
        patch: { status: "Escalated", escalated_to: actor.kind === "dm" ? "admin" : "dm" },
        event: {
          status: "Escalated",
          title: actor.kind === "dm" ? "Escalated to Super Admin" : "Escalated to District Magistrate",
          note: required(action.reason, "A reason"),
        },
        notify: actor.kind === "dm" ? ["admin", "citizen"] : ["dm", "citizen"],
      };
    case "feedback": {
      if (!Number.isInteger(action.rating) || action.rating < 1 || action.rating > 5) throw new WorkflowError("Choose a rating from 1 to 5.");
      return {
        patch: { rating: action.rating, feedback_comment: action.comment.trim(), feedback_at: iso },
        event: { status: "Resolved", title: "Citizen feedback received", note: `${action.rating}/5${action.comment.trim() ? ` — ${action.comment.trim()}` : ""}` },
        notify: ["dm"],
      };
    }
    case "reopen":
      return {
        patch: { status: "Reopened", stage: "dm", resolved_at: null, rating: null, feedback_comment: null, feedback_at: null },
        event: { status: "Reopened", title: "Reopened by citizen", note: required(action.reason, "A reason") },
        notify: ["dm"],
      };
  }
}

export const ACTION_LABEL: Record<ActionType, string> = {
  forward: "Forward to District Magistrate",
  reject: "Reject complaint",
  assign_department: "Assign to department",
  instruct: "Send instruction",
  assign_officer: "Assign to officer",
  start: "Start work",
  remark: "Add remark",
  submit_atr: "Submit Action Taken Report",
  approve_atr: "Approve report",
  reject_atr: "Return report",
  close: "Approve and close",
  send_back: "Send back for rework",
  escalate: "Escalate",
  feedback: "Give feedback",
  reopen: "Reopen complaint",
};
