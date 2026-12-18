import { redirect } from "next/navigation";
import LoginPageClient from "@/components/auth/LoginPageClient";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";

export default async function LoginPage() {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);

  if (user) {
    redirect("/dashboard");
  }

  return <LoginPageClient />;
}