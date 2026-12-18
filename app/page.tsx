import { redirect } from "next/navigation";
import GetStartedClient from "@/components/auth/GetStartedClient";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);

  if (user) {
    redirect("/dashboard");
  }

  return <GetStartedClient />;
}
