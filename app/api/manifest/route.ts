import { NextRequest, NextResponse } from "next/server";
import { getUserCustomLogoUrl } from "@/lib/branding-server";

export const dynamic = "force-dynamic";

const DEFAULT_ICONS = [
  { src: "/icons/agendaku-72.png", sizes: "72x72", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-96.png", sizes: "96x96", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-128.png", sizes: "128x128", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-144.png", sizes: "144x144", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-152.png", sizes: "152x152", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-384.png", sizes: "384x384", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/agendaku-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
  { src: "/icons/agendaku-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  { src: "/icons/agendaku-monochrome-192.png", sizes: "192x192", type: "image/png", purpose: "monochrome" },
  { src: "/icons/agendaku-monochrome-512.png", sizes: "512x512", type: "image/png", purpose: "monochrome" },
];

function getAllowedLogoUrl(rawLogo: string | null): string | null {
  if (!rawLogo) return null;
  const trimmed = rawLogo.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseUrl) {
      const allowedOrigin = new URL(supabaseUrl).origin;
      if (parsed.origin !== allowedOrigin) return null;
    }

    if (!parsed.pathname.includes("/storage/v1/object/public/undangan/")) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const queryLogo = getAllowedLogoUrl(request.nextUrl.searchParams.get("logo"));
  const customLogo = queryLogo ?? (await getUserCustomLogoUrl());

  const icons = customLogo
    ? [
        { src: customLogo, sizes: "192x192", type: "image/png", purpose: "any" },
        { src: customLogo, sizes: "512x512", type: "image/png", purpose: "any" },
        { src: customLogo, sizes: "192x192", type: "image/png", purpose: "maskable" },
        { src: customLogo, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ]
    : DEFAULT_ICONS;

  const manifest = {
    name: "AGENDAKU - Agenda Kepala Sekolah",
    short_name: "AGENDAKU",
    description: "Aplikasi Agenda Kegiatan Digital",
    start_url: "/",
    display: "standalone",
    background_color: "#f0fdfa",
    theme_color: "#0d9488",
    orientation: "portrait-primary",
    scope: "/",
    lang: "id",
    icons,
    categories: ["productivity", "education"],
    screenshots: [],
  };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": customLogo
        ? "no-store, max-age=0"
        : "public, max-age=3600, s-maxage=3600",
    },
  });
}
