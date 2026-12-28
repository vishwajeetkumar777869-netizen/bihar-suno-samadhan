import { describe, expect, it } from "vitest";

import { escalationLevel, isOverdue } from "@/lib/domain";
import { availableActions, planAction, WorkflowError, type Actor, type WorkflowGrievance } from "@/lib/workflow";

const citizen: Actor = { kind: "citizen", userId: "u-citizen", name: "Citizen" };
const admin: Actor = { kind: "admin", userId: "u-admin", name: "Admin", officialId: "o-admin", districtId: null, departmentId: null };
const siwanDm: Actor = { kind: "dm", userId: "u-dm", name: "DM Siwan", officialId: "o-dm", districtId: "SIW", departmentId: null };
const patnaDm: Actor = { ...siwanDm, userId: "u-dm2", officialId: "o-dm2", districtId: "PAT" };
const head: Actor = { kind: "head", userId: "u-head", name: "Head", officialId: "o-head", districtId: "SIW", departmentId: "RCD" };
const officer: Actor = { kind: "officer", userId: "u-off", name: "Officer", officialId: "o-off", districtId: "SIW", departmentId: "RCD" };

const base: WorkflowGrievance = {
  citizen_id: "u-citizen",
  district_id: "SIW",
  department_id: "RCD",
  status: "Submitted",
  stage: "admin",
  officer_id: null,
  rating: null,
};
const apply = (g: WorkflowGrievance, patch: object): WorkflowGrievance => ({ ...g, ...patch });
const future = new Date(Date.now() + 5 * 86_400_000).toISOString();

describe("complaint workflow", () => {
  it("moves a complaint through every step from submission to closure", () => {
    let g = base;
    g = apply(g, planAction(admin, g, { type: "forward", priority: "High" }).patch);
    expect(g).toMatchObject({ status: "Under Review", stage: "dm" });
    g = apply(g, planAction(siwanDm, g, { type: "assign_department", departmentId: "RCD" }).patch);
    expect(g).toMatchObject({ status: "Assigned", stage: "head" });
    g = apply(g, planAction(head, g, { type: "assign_officer", officerId: "o-off", deadline: future }).patch);
    expect(g).toMatchObject({ stage: "officer", officer_id: "o-off" });
    g = apply(g, planAction(officer, g, { type: "start" }).patch);
    expect(g.status).toBe("In Progress");
    g = apply(g, planAction(officer, g, { type: "submit_atr", description: "Road repaired", remarks: "", evidenceCount: 1 }).patch);
    expect(g).toMatchObject({ status: "Awaiting Verification", stage: "head_verify" });
    g = apply(g, planAction(head, g, { type: "approve_atr" }).patch);
    expect(g.stage).toBe("dm_review");
    g = apply(g, planAction(siwanDm, g, { type: "close" }).patch);
    expect(g).toMatchObject({ status: "Resolved", stage: "closed" });
    g = apply(g, planAction(citizen, g, { type: "feedback", rating: 4, comment: "Good" }).patch);
    expect(g.rating).toBe(4);
  });

  it("does not let a DM act on a complaint from another district", () => {
    const g = apply(base, { status: "Under Review", stage: "dm" });
    expect(() => planAction(patnaDm, g, { type: "assign_department", departmentId: "RCD" })).toThrow(WorkflowError);
    expect(availableActions(patnaDm, g)).toEqual([]);
  });

  it("requires proof of action before an officer can request closure", () => {
    const g = apply(base, { status: "In Progress", stage: "officer", officer_id: "o-off" });
    expect(() => planAction(officer, g, { type: "submit_atr", description: "Done", remarks: "", evidenceCount: 0 })).toThrow(/proof/);
  });

  it("only lets the assigned officer work on a complaint", () => {
    const g = apply(base, { status: "Assigned", stage: "officer", officer_id: "someone-else" });
    expect(() => planAction(officer, g, { type: "start" })).toThrow(WorkflowError);
  });

  it("returns a rejected report to the officer", () => {
    const g = apply(base, { status: "Awaiting Verification", stage: "head_verify", officer_id: "o-off" });
    expect(planAction(head, g, { type: "reject_atr", note: "Photo unclear" }).patch).toMatchObject({ stage: "officer", status: "In Progress" });
  });

  it("allows feedback only once and only after resolution", () => {
    expect(() => planAction(citizen, base, { type: "feedback", rating: 5, comment: "" })).toThrow(WorkflowError);
    const rated = apply(base, { status: "Resolved", stage: "closed", rating: 3 });
    expect(() => planAction(citizen, rated, { type: "feedback", rating: 5, comment: "" })).toThrow(WorkflowError);
  });

  it("sends a reopened complaint back to the District Magistrate", () => {
    const g = apply(base, { status: "Resolved", stage: "closed" });
    expect(planAction(citizen, g, { type: "reopen", reason: "Not fixed" }).patch).toMatchObject({ status: "Reopened", stage: "dm" });
  });

  it("does not let a citizen run official steps", () => {
    expect(() => planAction(citizen, base, { type: "forward", priority: "Low" })).toThrow(WorkflowError);
  });
});

describe("overdue complaints", () => {
  const now = Date.parse("2026-06-20T00:00:00Z");
  it("flags open complaints past their deadline and raises them by lateness", () => {
    expect(isOverdue({ status: "In Progress", deadline: "2026-06-19T00:00:00Z" }, now)).toBe(true);
    expect(isOverdue({ status: "Resolved", deadline: "2026-06-01T00:00:00Z" }, now)).toBe(false);
    expect(escalationLevel({ status: "Assigned", deadline: "2026-06-19T00:00:00Z" }, now)?.to).toBe("Head of Department");
    expect(escalationLevel({ status: "Assigned", deadline: "2026-06-16T00:00:00Z" }, now)?.to).toBe("District Magistrate");
    expect(escalationLevel({ status: "Assigned", deadline: "2026-06-10T00:00:00Z" }, now)?.to).toBe("Super Admin");
  });
});
