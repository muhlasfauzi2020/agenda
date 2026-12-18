import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import ProfilClient from "@/components/profil/ProfilClient";

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("users")
    .select("id, name, role, jabatan, nip, nama_sekolah")
    .eq("id", user.id)
    .single();

  return (
    <div className="min-h-screen">
      <div className="page-header">
        <h1 className="font-display font-bold text-lg text-slate-800">Profil</h1>
      </div>
      <ProfilClient userId={user.id} profile={profile} email={user.email ?? ""} />
    </div>
  );
}


