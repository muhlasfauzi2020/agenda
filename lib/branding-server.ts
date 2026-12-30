import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";

export async function getUserCustomLogoUrl(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const user = await getAuthenticatedUser(supabase);
    if (!user) return null;

    const { data: files, error } = await supabase.storage
      .from("undangan")
      .list(user.id, { limit: 10, search: "app-logo" });

    if (error || !files || files.length === 0) return null;

    const logoFile = files.find((file) => file.name === "app-logo");
    if (!logoFile) return null;

    const baseUrl = supabase.storage
      .from("undangan")
      .getPublicUrl(`${user.id}/app-logo`).data.publicUrl;

    const version = logoFile.updated_at
      ? new Date(logoFile.updated_at).getTime()
      : Date.now();

    return `${baseUrl}?v=${version}`;
  } catch {
    return null;
  }
}
