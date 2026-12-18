import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  try {
    new URL(url);

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const expiresAtMs = session?.expires_at ? session.expires_at * 1000 : 0;
    const needsRefresh = Boolean(session) && expiresAtMs - Date.now() < 5 * 60 * 1000;

    if (needsRefresh) {
      await supabase.auth.getUser();
    }
  } catch (error) {
    console.error("[middleware] updateSession failed:", error);
  }

  return response;
}
