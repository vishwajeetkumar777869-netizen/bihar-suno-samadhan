import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Runs on sign-in and when the app first loads for a signed-in user: makes sure the
 * citizen profile exists and links an official appointment made for this email.
 * An appointment is linked once; a revoked role never comes back by itself.
 */
export async function linkAccount(user: { id: string; email?: string | null | undefined; name?: string | null | undefined }) {
  const email = user.email?.trim().toLowerCase() ?? "";
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .upsert({ user_id: user.id, full_name: user.name ?? "", email }, { onConflict: "user_id", ignoreDuplicates: true });
  if (profileError) console.error("Could not create profile", profileError);
  if (!email) return;

  const { data: appointment } = await supabaseAdmin
    .from("officials")
    .select("id, role")
    .eq("email", email)
    .is("user_id", null)
    .eq("active", true)
    .maybeSingle();
  if (!appointment) return;

  const { data: linked, error } = await supabaseAdmin
    .from("officials")
    .update({ user_id: user.id })
    .eq("id", appointment.id)
    .is("user_id", null)
    .select("id");
  if (error || !linked?.length) {
    if (error) console.error("Could not link official appointment", error);
    return;
  }
  const { error: roleError } = await supabaseAdmin
    .from("user_roles")
    .upsert({ user_id: user.id, role: appointment.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
  if (roleError) console.error("Could not grant role", roleError);
}
