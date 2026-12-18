"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  BarChart2,
  UserCircle,
  LogOut,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const CinematicAgendaIntro = dynamic(() => import("@/components/auth/CinematicAgendaIntro"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 z-[160] bg-[#040f07]" aria-hidden="true" />,
});

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/agenda", icon: CalendarDays, label: "Agenda" },
  { href: "/agenda/tambah", icon: PlusCircle, label: "Tambah", isAction: true },
  { href: "/rekap", icon: BarChart2, label: "Rekap" },
  { href: "/profil", icon: UserCircle, label: "Profil" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const [isClosingApp, setIsClosingApp] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const actionItem = NAV_ITEMS.find((item) => item.isAction);
  const isLogoutBusy = loggingOut || isClosingApp;

  function handleLogoutRequest() {
    if (isLogoutBusy) return;
    if (!confirm("Yakin ingin keluar dari akun?")) return;

    setLogoutError("");
    setIsClosingApp(true);
  }

  const handleCloseAnimationComplete = useCallback(async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      window.sessionStorage.setItem("agendaku_skip_intro", "1");
      window.location.replace("/");
    } catch (error) {
      console.error("[logout] signOut failed:", error);
      setLogoutError("Gagal keluar. Coba lagi.");
      setLoggingOut(false);
      setIsClosingApp(false);
    }
  }, [loggingOut]);

  return (
    <div className={cn("min-h-screen", isClosingApp && "overflow-hidden")}>
      {isClosingApp && (
        <CinematicAgendaIntro mode="close" onComplete={handleCloseAnimationComplete} />
      )}

      <div
        className={cn(
          "mx-auto w-full max-w-[1520px] lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:grid-cols-[292px_minmax(0,1fr)] xl:gap-8 xl:px-8",
          isClosingApp && "pointer-events-none"
        )}
      >
        <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
          <div className="card bg-gradient-to-br from-primary-600 to-primary-500 text-white border-0 mt-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-primary-100">Aplikasi Pribadi</p>
            <h1 className="font-display text-2xl font-bold mt-1">AGENDAKU</h1>
            <p className="text-sm text-primary-100 mt-1">Dengan Agenda Kegiatan Terdata</p>
          </div>

          <nav className="card mt-4 p-2 space-y-1.5 flex-1">
            {NAV_ITEMS.filter((item) => !item.isAction).map(({ href, icon: Icon, label }) => {
              const isActive = href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-slate-500 hover:bg-surface-50 hover:text-slate-700"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {actionItem && (
            <Link href={actionItem.href} className="btn-primary mt-4 w-full justify-center py-3">
              <PlusCircle className="w-4 h-4" />
              {actionItem.label}
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogoutRequest}
            disabled={isLogoutBusy}
            className="btn-secondary mt-3 mb-5 w-full justify-center py-3 text-red-600 border-red-100 hover:bg-red-50"
          >
            {isLogoutBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            {isClosingApp ? "Menutup..." : loggingOut ? "Keluar..." : "Keluar"}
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

          <main className="flex-1 w-full max-w-[1100px] mx-auto pb-24 lg:pb-10 lg:pt-6 xl:max-w-[1180px]">
            {children}
          </main>
        </div>
      </div>

      <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-surface-100 shadow-[0_-4px_16px_-4px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="max-w-lg mx-auto flex items-center justify-around h-[4.25rem] sm:h-[4.5rem] px-1">
          {NAV_ITEMS.map(({ href, icon: Icon, label, isAction }) => {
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
                  {label}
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