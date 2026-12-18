import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";

export default async function HomePage() {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);

  if (user) {
    redirect("/dashboard");
  }

  redirect("/auth/login");
}
