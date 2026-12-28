import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { PRIORITIES } from "./domain";
import {
  deleteBlockImpl,
  deleteDistrictImpl,
  deleteOfficialImpl,
  documentUrlImpl,
  getMeImpl,
  performActionImpl,
  publicDataImpl,
  saveBlockImpl,
  saveDepartmentImpl,
  saveDistrictImpl,
  saveOfficialImpl,
  submitGrievanceImpl,
  trackImpl,
  updateProfileImpl,
} from "./portal.server";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const upload = z.object({
  path: z.string().min(3).max(400),
  name: z.string().min(1).max(200),
  size: z.number().int().min(0).max(5 * 1024 * 1024),
  mime: z.string().max(100),
});
const mobile = z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
const code = z.string().trim().toUpperCase().regex(/^[A-Z]{2,5}$/, "Use 2 to 5 letters");
const optionalNote = z.string().trim().max(1000).optional();

export const getPublicData = createServerFn({ method: "GET" }).handler(async () => publicDataImpl());

export const trackGrievance = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ code: z.string().trim().max(40) }).parse(d))
  .handler(async ({ data }) => trackImpl(data.code.toUpperCase()));

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => getMeImpl(context));

export const submitGrievance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: text(2, 100),
        mobile,
        email: z.union([z.literal(""), z.string().trim().email().max(200)]),
        districtId: z.string().min(2).max(5),
        blockId: z.string().uuid(),
        panchayat: text(2, 120),
        departmentId: z.string().min(2).max(5),
        category: text(2, 120),
        subject: text(5, 150),
        description: text(20, 3000),
        files: z.array(upload).max(5),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => submitGrievanceImpl(context, data));

const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("forward"), priority: z.enum(PRIORITIES), note: optionalNote }),
  z.object({ type: z.literal("reject"), reason: text(3, 1000) }),
  z.object({ type: z.literal("assign_department"), departmentId: z.string().min(2).max(5), note: optionalNote }),
  z.object({ type: z.literal("instruct"), note: text(3, 1000) }),
  z.object({ type: z.literal("assign_officer"), officerId: z.string().uuid(), deadline: z.string().min(8).max(40), note: optionalNote }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("remark"), note: text(3, 1000) }),
  z.object({ type: z.literal("submit_atr"), description: text(10, 3000), remarks: z.string().trim().max(2000), files: z.array(upload).max(5) }),
  z.object({ type: z.literal("approve_atr"), note: optionalNote }),
  z.object({ type: z.literal("reject_atr"), note: text(3, 1000) }),
  z.object({ type: z.literal("close"), note: optionalNote }),
  z.object({ type: z.literal("send_back"), note: text(3, 1000) }),
  z.object({ type: z.literal("escalate"), reason: text(3, 1000) }),
  z.object({ type: z.literal("feedback"), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000) }),
  z.object({ type: z.literal("reopen"), reason: text(3, 1000) }),
]);

export const performAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ grievanceId: z.string().uuid(), action }).parse(d))
  .handler(async ({ data, context }) => performActionImpl(context, data.grievanceId, data.action));

export const getDocumentUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => documentUrlImpl(context, data.id));

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        full_name: text(2, 100),
        mobile: z.union([z.literal(""), mobile]),
        district_id: z.string().min(2).max(5).nullable(),
        address: z.string().trim().max(300),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => updateProfileImpl(context, data));

export const saveDistrict = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: code, name: text(2, 80), active: z.boolean(), isNew: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => saveDistrictImpl(context, data));

export const deleteDistrict = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().min(2).max(5) }).parse(d))
  .handler(async ({ data, context }) => deleteDistrictImpl(context, data.id));

export const saveBlock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid().optional(), district_id: z.string().min(2).max(5), name: text(2, 80) }).parse(d))
  .handler(async ({ data, context }) => saveBlockImpl(context, data));

export const deleteBlock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => deleteBlockImpl(context, data.id));

export const saveDepartment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: code,
        name: text(2, 80),
        description: z.string().trim().max(200),
        sla_days: z.number().int().min(1).max(180),
        categories: z.array(text(2, 80)).min(1).max(20),
        active: z.boolean(),
        isNew: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => saveDepartmentImpl(context, data));

export const saveOfficial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        email: z.string().trim().email().max(200),
        full_name: text(2, 100),
        designation: z.string().trim().max(100),
        role: z.enum(["admin", "dm", "head", "officer"]),
        district_id: z.string().min(2).max(5).nullable(),
        department_id: z.string().min(2).max(5).nullable(),
        active: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => saveOfficialImpl(context, data));

export const deleteOfficial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => deleteOfficialImpl(context, data.id));
