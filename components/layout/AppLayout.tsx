"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  BarChart2,
  UserCircle,
  LogOut,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { clearNonSensitiveCache } from "@/lib/client-cache";
import {
  applyFavicon,
  DEFAULT_LOGO_PATH,
  getStoredLogoUrl,
  LOGO_STORAGE_KEY,
  LOGO_UPDATED_EVENT,
} from "@/lib/branding";

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard", mobileLabel: "Dashboard" },
  { href: "/agenda", icon: CalendarDays, label: "Input Kegiatan", mobileLabel: "Kegiatan" },
  { href: "/agenda/tambah", icon: PlusCircle, label: "Tambah", mobileLabel: "Tambah", isAction: true },
  { href: "/rekap", icon: BarChart2, label: "Rekap Kegiatan", mobileLabel: "Rekap" },
  { href: "/profil", icon: UserCircle, label: "Profil", mobileLabel: "Profil" },
];

const SIDEBAR_STORAGE_KEY = "agendaku_sidebar_collapsed";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>(DEFAULT_LOGO_PATH);
  const actionItem = NAV_ITEMS.find((item) => item.isAction);
  const isLogoutBusy = loggingOut;

  useEffect(() => {
    const stored = getStoredLogoUrl();
    if (stored) {
      setLogoUrl(stored);
      applyFavicon(stored);
    } else {
      // Sync custom logo from Supabase Storage for fresh mobile/incognito sessions
      fetch("/api/branding/logo", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { url?: string | null } | null) => {
          if (data?.url) {
            setLogoUrl(data.url);
            applyFavicon(data.url);
            try {
              window.localStorage.setItem(LOGO_STORAGE_KEY, data.url);
            } catch {
              // ignore storage error
            }
          }
        })
        .catch(() => {
          // ignore offline error
        });
    }

    const onLogoUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ url: string | null }>;
      const nextUrl = custom.detail?.url ?? null;
      setLogoUrl(nextUrl || DEFAULT_LOGO_PATH);
    };

    window.addEventListener(LOGO_UPDATED_EVENT, onLogoUpdated);
    return () => window.removeEventListener(LOGO_UPDATED_EVENT, onLogoUpdated);
  }, []);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }

    for (const item of NAV_ITEMS) {
      if (item.href !== pathname) {
        router.prefetch(item.href);
      }
    }
  }, [pathname, router]);

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
      return next;
    });
  }

  async function handleLogoutRequest() {
    if (loggingOut) return;

    setLogoutError("");
    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      clearNonSensitiveCache();
      window.location.replace("/");
    } catch (error) {
      console.error("[logout] signOut failed:", error);
      setLogoutError("Gagal keluar. Coba lagi.");
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen">
      <div
        className={cn(
          "mx-auto w-full max-w-[1520px] lg:grid lg:gap-5 lg:px-5 xl:gap-6 xl:px-6",
          collapsed
            ? "lg:grid-cols-[72px_minmax(0,1fr)]"
            : "lg:grid-cols-[224px_minmax(0,1fr)]"
        )}
      >
        <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)]">
          <div
            className={cn(
              "rounded-2xl bg-gradient-to-br from-primary-600 to-primary-500 text-white shadow-card flex items-center",
              collapsed ? "justify-center p-2.5 flex-col gap-2" : "justify-between px-3.5 py-3 gap-2"
            )}
          >
            {collapsed ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logoUrl}
                alt="Logo AGENDAKU"
                onError={() => {
                  if (logoUrl !== DEFAULT_LOGO_PATH) setLogoUrl(DEFAULT_LOGO_PATH);
                }}
                className="w-8 h-8 rounded-xl bg-white/95 object-contain p-0.5 shadow-sm"
              />
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt="Logo AGENDAKU"
                  onError={() => {
                    if (logoUrl !== DEFAULT_LOGO_PATH) setLogoUrl(DEFAULT_LOGO_PATH);
                  }}
                  className="w-9 h-9 rounded-xl bg-white/95 object-contain p-0.5 shadow-sm shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="font-display text-base font-bold leading-tight tracking-wide">
                    AGENDAKU
                  </h1>
                  <p className="text-[11px] text-primary-100 truncate">
                    Agenda Kepala Sekolah
                  </p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={toggleSidebar}
              title={collapsed ? "Buka sidebar" : "Tutup sidebar"}
              aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
              className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="card mt-3 p-1.5 space-y-1 flex-1">
            {NAV_ITEMS.filter((item) => !item.isAction).map(({ href, icon: Icon, label }) => {
              const isActive = href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  className={cn(
                    "flex items-center rounded-xl py-2 text-sm font-semibold transition-colors",
                    collapsed ? "justify-center px-2" : "gap-2.5 px-3",
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-slate-500 hover:bg-surface-50 hover:text-slate-700"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </nav>

          {actionItem && (
            <Link
              href={actionItem.href}
              title={collapsed ? actionItem.label : undefined}
              className={cn(
                "btn-primary mt-3 w-full justify-center py-2.5 text-sm",
                collapsed && "px-0"
              )}
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{actionItem.label}</span>}
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogoutRequest}
            disabled={isLogoutBusy}
            title={collapsed ? "Keluar" : undefined}
            className={cn(
              "btn-secondary mt-2 mb-4 w-full justify-center py-2.5 text-sm text-red-600 border-red-100 hover:bg-red-50",
              collapsed && "px-0"
            )}
          >
            {isLogoutBusy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <LogOut className="w-4 h-4 shrink-0" />
            )}
            {!collapsed && <span>{loggingOut ? "Keluar..." : "Keluar"}</span>}
          </button>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-col">
          {logoutError && (
            <div className="mx-auto mt-4 w-full max-w-[1100px] px-4 lg:px-0">
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {logoutError}
              </p>
            </div>
          )}

          <main
            className={cn(
              "flex-1 w-full mx-auto pb-24 lg:pb-10 lg:pt-5",
              collapsed ? "max-w-[1280px]" : "max-w-[1160px]"
            )}
          >
            {children}
          </main>
        </div>
      </div>

      <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-surface-100 shadow-[0_-4px_16px_-4px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="max-w-lg mx-auto flex items-center justify-around h-[4.25rem] sm:h-[4.5rem] px-1">
          {NAV_ITEMS.map(({ href, icon: Icon, label, mobileLabel, isAction }) => {
            const isActive = isAction
              ? false
              : href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);

            if (isAction) {
              return (
                <Link key={href} href={href} className="flex flex-col items-center -mt-4 sm:-mt-5 group shrink-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary-500 rounded-2xl flex items-center justify-center shadow-float group-active:scale-95 transition-transform duration-150">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold text-primary-600 mt-0.5 sm:mt-1">{label}</span>
                </Link>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1 rounded-xl transition-all duration-150 min-w-0",
                  isActive ? "text-primary-600" : "text-slate-400 hover:text-slate-600"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl transition-all duration-150",
                    isActive ? "bg-primary-50" : ""
                  )}
                >
                  <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                </div>
                <span className={cn("text-[10px] font-semibold truncate", isActive ? "text-primary-600" : "text-slate-400")}>
                  {mobileLabel ?? label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogoutRequest}
            disabled={isLogoutBusy}
            className="flex flex-col items-center gap-0.5 sm:gap-1 px-1.5 sm:px-3 py-1 rounded-xl text-red-500 disabled:opacity-60 min-w-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl bg-red-50">
              {isLogoutBusy ? (
                <Loader2 className="w-[18px] h-[18px] sm:w-5 sm:h-5 animate-spin" />
              ) : (
                <LogOut className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
              )}
            </div>
            <span className="text-[10px] font-semibold">Keluar</span>
          </button>
        </div>
      </nav>
    </div>
  );
}