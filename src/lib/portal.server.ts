import type { SupabaseClient, JwtPayload } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import { linkAccount } from "./account.server";
import type { OfficialRole, Priority } from "./domain";
import { planAction, WorkflowError, type Action, type Actor, type Audience } from "./workflow";

export type Ctx = { supabase: SupabaseClient<Database>; userId: string; claims: JwtPayload };
export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
export type UploadRef = { path: string; name: string; size: number; mime: string };

const BUCKET = "grievance-files";
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

function claimString(claims: JwtPayload, key: string): string | null {
  const value = (claims as Record<string, unknown>)[key];
  return typeof value === "string" && value ? value : null;
}

async function loadOfficial(ctx: Ctx) {
  const { data } = await ctx.supabase
    .from("officials")
    .select("id, full_name, designation, role, district_id, department_id, email")
    .eq("user_id", ctx.userId)
    .eq("active", true)
    .maybeSingle();
  if (!data) return null;
  const { data: granted } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: data.role });
  return granted ? data : null;
}

export async function getMeImpl(ctx: Ctx) {
  const email = claimString(ctx.claims, "email");
  await linkAccount({ id: ctx.userId, email, name: claimString(ctx.claims, "name") });
  const [{ data: profile }, official] = await Promise.all([
    ctx.supabase.from("profiles").select("full_name, mobile, email, district_id, address").eq("user_id", ctx.userId).maybeSingle(),
    loadOfficial(ctx),
  ]);
  return {
    userId: ctx.userId,
    email: email ?? profile?.email ?? "",
    profile: profile ?? { full_name: "", mobile: "", email: email ?? "", district_id: null, address: "" },
    official,
  };
}

async function getActor(ctx: Ctx): Promise<Actor> {
  const official = await loadOfficial(ctx);
  if (official) {
    return {
      kind: official.role as OfficialRole,
      userId: ctx.userId,
      name: official.full_name,
      officialId: official.id,
      districtId: official.district_id,
      departmentId: official.department_id,
    };
  }
  const { data: profile } = await ctx.supabase.from("profiles").select("full_name").eq("user_id", ctx.userId).maybeSingle();
  return { kind: "citizen", userId: ctx.userId, name: profile?.full_name || "Citizen" };
}

const ROLE_TITLE: Record<Actor["kind"], string> = {
  citizen: "Citizen",
  admin: "Super Admin",
  dm: "District Magistrate",
  head: "Head of Department",
  officer: "Department Officer",
};

async function recipients(
  audiences: Audience[],
  g: { citizen_id: string; district_id: string; department_id: string; officer_id: string | null },
  exclude: string,
): Promise<string[]> {
  const ids = new Set<string>();
  for (const audience of audiences) {
    if (audience === "citizen") {
      ids.add(g.citizen_id);
      continue;
    }
    let query = supabaseAdmin.from("officials").select("user_id").eq("active", true).not("user_id", "is", null);
    if (audience === "admin") query = query.eq("role", "admin");
    else if (audience === "dm") query = query.eq("role", "dm").eq("district_id", g.district_id);
    else if (audience === "head") query = query.eq("role", "head").eq("district_id", g.district_id).eq("department_id", g.department_id);
    else {
      if (!g.officer_id) continue;
      query = query.eq("id", g.officer_id);
    }
    const { data } = await query;
    for (const row of data ?? []) if (row.user_id) ids.add(row.user_id);
  }
  ids.delete(exclude);
  return [...ids];
}

async function notify(userIds: string[], grievanceId: string, title: string, body: string) {
  if (!userIds.length) return;
  const { error } = await supabaseAdmin
    .from("notifications")
    .insert(userIds.map((user_id) => ({ user_id, grievance_id: grievanceId, title, body })));
  if (error) console.error("Could not create notifications", error);
}

function ownUploads(ctx: Ctx, files: UploadRef[]): boolean {
  return files.every((f) => f.path.startsWith(`${ctx.userId}/`) && !f.path.includes(".."));
}

async function saveDocuments(ctx: Ctx, grievanceId: string, kind: "complaint" | "evidence", files: UploadRef[]) {
  if (!files.length) return;
  const { error } = await supabaseAdmin.from("documents").insert(
    files.map((f) => ({ grievance_id: grievanceId, kind, path: f.path, name: f.name, size_bytes: f.size, mime: f.mime, uploaded_by: ctx.userId })),
  );
  if (error) console.error("Could not save documents", error);
}

export type SubmitInput = {
  name: string;
  mobile: string;
  email: string;
  districtId: string;
  blockId: string;
  panchayat: string;
  departmentId: string;
  category: string;
  subject: string;
  description: string;
  files: UploadRef[];
};

export async function submitGrievanceImpl(ctx: Ctx, input: SubmitInput): Promise<Result<{ id: string; code: string }>> {
  if (!ownUploads(ctx, input.files)) return fail("The uploaded files could not be verified. Please attach them again.");
  const [{ data: department }, { data: block }] = await Promise.all([
    supabaseAdmin.from("departments").select("id, sla_days, categories, active").eq("id", input.departmentId).maybeSingle(),
    supabaseAdmin.from("blocks").select("id, district_id").eq("id", input.blockId).maybeSingle(),
  ]);
  if (!department?.active) return fail("Please choose a department.");
  if (!block || block.district_id !== input.districtId) return fail("Please choose a block in the selected district.");
  if (!department.categories.includes(input.category)) return fail("Please choose a complaint category.");

  const deadline = new Date(Date.now() + department.sla_days * 86_400_000).toISOString();
  const { data: created, error } = await supabaseAdmin
    .from("grievances")
    .insert({
      citizen_id: ctx.userId,
      citizen_name: input.name,
      citizen_mobile: input.mobile,
      citizen_email: input.email,
      district_id: input.districtId,
      block_id: input.blockId,
      panchayat: input.panchayat,
      department_id: input.departmentId,
      category: input.category,
      subject: input.subject,
      description: input.description,
      deadline,
    })
    .select("id, code, citizen_id, district_id, department_id, officer_id")
    .single();
  if (error || !created) {
    console.error("Could not create grievance", error);
    return fail("The complaint could not be submitted. Please try again.");
  }

  await Promise.all([
    supabaseAdmin.from("grievance_events").insert({
      grievance_id: created.id,
      status: "Submitted",
      title: "Complaint submitted",
      note: "Your complaint has been registered and sent to the administration.",
      actor_name: input.name,
      actor_role: "Citizen",
    }),
    saveDocuments(ctx, created.id, "complaint", input.files),
    supabaseAdmin
      .from("profiles")
      .upsert({ user_id: ctx.userId, full_name: input.name, mobile: input.mobile, email: input.email, district_id: input.districtId }, { onConflict: "user_id" }),
  ]);
  await notify(await recipients(["admin"], created, ctx.userId), created.id, "New complaint received", `${created.code}: ${input.subject}`);
  return { ok: true, id: created.id, code: created.code };
}

export type ActionInput =
  | Exclude<Action, { type: "submit_atr" }>
  | { type: "submit_atr"; description: string; remarks: string; files: UploadRef[] };

export async function performActionImpl(ctx: Ctx, grievanceId: string, input: ActionInput): Promise<Result> {
  const actor = await getActor(ctx);
  // Read as the signed-in user: a complaint they may not see is simply not found.
  const { data: g } = await ctx.supabase.from("grievances").select("*").eq("id", grievanceId).maybeSingle();
  if (!g) return fail("Complaint not found.");

  let action: Action;
  if (input.type === "submit_atr") {
    if (!ownUploads(ctx, input.files)) return fail("The uploaded files could not be verified. Please attach them again.");
    action = { type: "submit_atr", description: input.description, remarks: input.remarks, evidenceCount: input.files.length };
  } else action = input;

  let plan;
  try {
    plan = planAction(actor, g, action);
  } catch (error) {
    if (error instanceof WorkflowError) return fail(error.message);
    throw error;
  }

  if (action.type === "assign_department") {
    const { data: department } = await supabaseAdmin.from("departments").select("id, active").eq("id", action.departmentId).maybeSingle();
    if (!department?.active) return fail("Please choose a department.");
  }
  if (action.type === "assign_officer") {
    const { data: officer } = await supabaseAdmin
      .from("officials")
      .select("id, role, active, district_id, department_id")
      .eq("id", action.officerId)
      .maybeSingle();
    if (!officer || !officer.active || officer.role !== "officer" || officer.district_id !== g.district_id || officer.department_id !== g.department_id) {
      return fail("Choose an active officer of this department and district.");
    }
  }

  if (Object.keys(plan.patch).length) {
    const { data: updated, error } = await supabaseAdmin
      .from("grievances")
      .update(plan.patch)
      .eq("id", g.id)
      .eq("stage", g.stage)
      .eq("status", g.status)
      .select("id");
    if (error) {
      console.error("Could not update grievance", error);
      return fail("The change could not be saved. Please try again.");
    }
    if (!updated?.length) return fail("This complaint was just updated by someone else. Please reload and try again.");
  }

  const { error: eventError } = await supabaseAdmin.from("grievance_events").insert({
    grievance_id: g.id,
    status: plan.event.status,
    title: plan.event.title,
    note: plan.event.note,
    actor_name: actor.name,
    actor_role: ROLE_TITLE[actor.kind],
  });
  if (eventError) console.error("Could not record timeline event", eventError);

  if (plan.report?.mode === "create") {
    const { error } = await supabaseAdmin.from("action_reports").insert({
      grievance_id: g.id,
      officer_id: actor.kind === "citizen" ? null : actor.officialId,
      officer_name: actor.name,
      description: plan.report.description,
      remarks: plan.report.remarks,
    });
    if (error) console.error("Could not save action report", error);
    if (input.type === "submit_atr") await saveDocuments(ctx, g.id, "evidence", input.files);
  } else if (plan.report?.mode === "review") {
    const { data: latest } = await supabaseAdmin
      .from("action_reports")
      .select("id")
      .eq("grievance_id", g.id)
      .eq("status", "Submitted")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest) {
      await supabaseAdmin
        .from("action_reports")
        .update({ status: plan.report.approved ? "Approved" : "Rejected", review_note: plan.report.note, reviewed_at: new Date().toISOString() })
        .eq("id", latest.id);
    }
  }

  const after = {
    citizen_id: g.citizen_id,
    district_id: g.district_id,
    department_id: plan.patch.department_id ?? g.department_id,
    officer_id: plan.patch.officer_id === undefined ? g.officer_id : plan.patch.officer_id,
  };
  await notify(await recipients(plan.notify, after, ctx.userId), g.id, plan.event.title, `${g.code}: ${g.subject}`);
  return { ok: true };
}

export async function documentUrlImpl(ctx: Ctx, documentId: string): Promise<Result<{ url: string }>> {
  const { data: doc } = await ctx.supabase.from("documents").select("path, name").eq("id", documentId).maybeSingle();
  if (!doc) return fail("Document not found.");
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(doc.path, 300);
  if (error || !data) return fail("The document could not be opened.");
  return { ok: true, url: data.signedUrl };
}

export async function updateProfileImpl(
  ctx: Ctx,
  input: { full_name: string; mobile: string; district_id: string | null; address: string },
): Promise<Result> {
  const { error } = await ctx.supabase.from("profiles").upsert({ user_id: ctx.userId, ...input }, { onConflict: "user_id" });
  return error ? fail("Your profile could not be saved.") : { ok: true };
}

// ---------- Public (no sign-in) ----------

export async function publicDataImpl() {
  const blocks: { id: string; district_id: string; name: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin.from("blocks").select("id, district_id, name").order("name").order("id").range(from, from + 999);
    if (error) throw new Error("Could not load blocks");
    blocks.push(...data);
    if (data.length < 1000) break;
  }
  const [districts, departments, stats] = await Promise.all([
    supabaseAdmin.from("districts").select("id, name, active").order("name"),
    supabaseAdmin.from("departments").select("id, name, description, sla_days, categories, active").order("name"),
    supabaseAdmin.rpc("public_stats"),
  ]);
  if (districts.error || departments.error) throw new Error("Could not load reference data");
  const raw = (stats.data ?? {}) as { total?: number; resolved?: number; in_progress?: number; pending?: number; by_district?: { id: string; total: number; resolved: number }[] };
  return {
    districts: districts.data,
    blocks,
    departments: departments.data,
    stats: {
      total: raw.total ?? 0,
      resolved: raw.resolved ?? 0,
      inProgress: raw.in_progress ?? 0,
      pending: raw.pending ?? 0,
      byDistrict: raw.by_district ?? [],
    },
  };
}

/** Public tracking shows progress only: no names, contact details or complaint text. */
export async function trackImpl(code: string) {
  const { data: g } = await supabaseAdmin
    .from("grievances")
    .select("id, code, status, stage, district_id, department_id, category, created_at, deadline, resolved_at")
    .eq("code", code)
    .maybeSingle();
  if (!g) return null;
  const { data: events } = await supabaseAdmin
    .from("grievance_events")
    .select("status, title, created_at")
    .eq("grievance_id", g.id)
    .order("created_at");
  const { id: _id, ...rest } = g;
  return { ...rest, events: events ?? [] };
}

// ---------- Super Admin management ----------

async function requireAdmin(ctx: Ctx): Promise<boolean> {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  return data === true;
}
const NOT_ADMIN = fail("Only the Super Admin can do this.");
const inUse = (code: string | undefined) => code === "23503";

export async function saveDistrictImpl(ctx: Ctx, input: { id: string; name: string; active: boolean; isNew: boolean }): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { error } = input.isNew
    ? await supabaseAdmin.from("districts").insert({ id: input.id, name: input.name, active: input.active })
    : await supabaseAdmin.from("districts").update({ name: input.name, active: input.active }).eq("id", input.id);
  if (error) return fail(error.code === "23505" ? "A district with this code or name already exists." : "The district could not be saved.");
  return { ok: true };
}
export async function deleteDistrictImpl(ctx: Ctx, id: string): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { error } = await supabaseAdmin.from("districts").delete().eq("id", id);
  if (error) return fail(inUse(error.code) ? "This district has complaints or officials, so it cannot be deleted. Mark it inactive instead." : "The district could not be deleted.");
  return { ok: true };
}
export async function saveBlockImpl(ctx: Ctx, input: { id?: string | undefined; district_id: string; name: string }): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { error } = input.id
    ? await supabaseAdmin.from("blocks").update({ name: input.name, district_id: input.district_id }).eq("id", input.id)
    : await supabaseAdmin.from("blocks").insert({ name: input.name, district_id: input.district_id });
  if (error) return fail(error.code === "23505" ? "This district already has a block with that name." : "The block could not be saved.");
  return { ok: true };
}
export async function deleteBlockImpl(ctx: Ctx, id: string): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { error } = await supabaseAdmin.from("blocks").delete().eq("id", id);
  return error ? fail("The block could not be deleted.") : { ok: true };
}
export async function saveDepartmentImpl(
  ctx: Ctx,
  input: { id: string; name: string; description: string; sla_days: number; categories: string[]; active: boolean; isNew: boolean },
): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { isNew, id, ...fields } = input;
  const { error } = isNew
    ? await supabaseAdmin.from("departments").insert({ id, ...fields })
    : await supabaseAdmin.from("departments").update(fields).eq("id", id);
  if (error) return fail(error.code === "23505" ? "A department with this code or name already exists." : "The department could not be saved.");
  return { ok: true };
}

export type OfficialInput = {
  id?: string | undefined;
  email: string;
  full_name: string;
  designation: string;
  role: OfficialRole;
  district_id: string | null;
  department_id: string | null;
  active: boolean;
};

export async function saveOfficialImpl(ctx: Ctx, input: OfficialInput): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const needsDistrict = input.role !== "admin";
  const needsDepartment = input.role === "head" || input.role === "officer";
  if (needsDistrict && !input.district_id) return fail("Choose a district for this role.");
  if (needsDepartment && !input.department_id) return fail("Choose a department for this role.");
  const fields = {
    email: input.email.toLowerCase(),
    full_name: input.full_name,
    designation: input.designation,
    role: input.role,
    district_id: needsDistrict ? input.district_id : null,
    department_id: needsDepartment ? input.department_id : null,
    active: input.active,
  };

  if (!input.id) {
    const { error } = await supabaseAdmin.from("officials").insert(fields);
    if (error) return fail(error.code === "23505" ? "An official with this email already exists." : "The account could not be created.");
    return { ok: true };
  }

  const { data: existing } = await supabaseAdmin.from("officials").select("id, email, user_id, role").eq("id", input.id).maybeSingle();
  if (!existing) return fail("Official not found.");
  if (existing.user_id === ctx.userId && (!input.active || input.role !== "admin")) {
    return fail("You cannot remove your own Super Admin access.");
  }
  // A changed email belongs to a different person: unlink the previous account.
  const emailChanged = existing.email !== fields.email;
  const { error } = await supabaseAdmin
    .from("officials")
    .update({ ...fields, ...(emailChanged ? { user_id: null } : {}) })
    .eq("id", input.id);
  if (error) return fail(error.code === "23505" ? "An official with this email already exists." : "The account could not be saved.");

  if (existing.user_id) {
    await supabaseAdmin.from("user_roles").delete().eq("user_id", existing.user_id);
    if (!emailChanged && input.active) {
      await supabaseAdmin.from("user_roles").insert({ user_id: existing.user_id, role: input.role });
    }
  }
  return { ok: true };
}

export async function deleteOfficialImpl(ctx: Ctx, id: string): Promise<Result> {
  if (!(await requireAdmin(ctx))) return NOT_ADMIN;
  const { data: existing } = await supabaseAdmin.from("officials").select("user_id").eq("id", id).maybeSingle();
  if (!existing) return fail("Official not found.");
  if (existing.user_id === ctx.userId) return fail("You cannot remove your own Super Admin access.");
  const { error } = await supabaseAdmin.from("officials").delete().eq("id", id);
  if (error) return fail("The account could not be removed.");
  if (existing.user_id) await supabaseAdmin.from("user_roles").delete().eq("user_id", existing.user_id);
  return { ok: true };
}

export type { Priority };
