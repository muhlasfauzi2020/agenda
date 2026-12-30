import { NextResponse } from "next/server";
import { getUserCustomLogoUrl } from "@/lib/branding-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = await getUserCustomLogoUrl();
  return NextResponse.json(
    { url },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
