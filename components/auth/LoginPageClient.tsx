"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Loader2, LogIn, IdCard, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const SKIP_INTRO_KEY = "agendaku_skip_intro";
const INTRO_FADE_OUT_MS = 460;
const INTRO_MAX_WAIT_MS = 2600;

type IntroPhase = "boot" | "playing" | "fading" | "hidden";

const CinematicAgendaIntro = dynamic(
  () =>
    import("@/components/auth/CinematicAgendaIntro").catch(() => ({
      default: () => null,
    })),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function LoginPageClient() {
  const fadeTimerRef = useRef<number | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [introPhase, setIntroPhase] = useState<IntroPhase>("boot");

  const handleIntroComplete = useCallback(() => {
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
    }

    setIntroPhase("fading");
    fadeTimerRef.current = window.setTimeout(() => {
      setIntroPhase("hidden");
      fadeTimerRef.current = null;
    }, INTRO_FADE_OUT_MS);
  }, []);

  useEffect(() => {
    const shouldSkip = window.sessionStorage.getItem(SKIP_INTRO_KEY) === "1";
    if (shouldSkip) {
      window.sessionStorage.removeItem(SKIP_INTRO_KEY);
      setIntroPhase("hidden");
      return;
    }
    setIntroPhase("playing");
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (introPhase !== "playing") return;

    // Failsafe: jika intro gagal load/render, jangan biarkan layar kosong.
    const guardTimer = window.setTimeout(() => {
      setIntroPhase((current) => (current === "playing" ? "hidden" : current));
    }, INTRO_MAX_WAIT_MS);

    return () => window.clearTimeout(guardTimer);
  }, [introPhase]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const cleanIdentifier = identifier.trim();

    if (!cleanIdentifier || !password.trim()) {
      setError("NIP / Email dan password wajib diisi.");
      return;
    }

    const supabase = createClient();

    setLoading(true);
    try {
      let loginEmail = cleanIdentifier;

      if (!cleanIdentifier.includes("@")) {
        const cleanNip = cleanIdentifier.replace(/\s+/g, "");
        const { data: resolvedEmail } = await supabase.rpc("get_login_email_by_nip", {
          p_nip: cleanNip,
        });
        loginEmail =
          typeof resolvedEmail === "string" && resolvedEmail.includes("@")
            ? resolvedEmail
            : `${cleanNip}@agendaku.local`;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (signInError) {
        setError(
          signInError.message.toLowerCase().includes("invalid login credentials")
            ? "NIP / Email atau password salah."
            : signInError.message
        );
        return;
      }

      // Gunakan hard navigation agar cookie auth sudah terbaca server dan mencegah flicker loop.
      window.location.replace("/dashboard");
    } catch {
      setError("Gagal login. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const introVisible = introPhase === "playing" || introPhase === "fading";
  const introFading = introPhase === "fading";

  return (
    <>
      {introVisible && (
        <CinematicAgendaIntro mode="open" fadeOut={introFading} onComplete={handleIntroComplete} />
      )}

      <main
        className={`min-h-screen grid place-items-center px-4 py-6 sm:px-6 lg:px-8 transition-[opacity,transform,filter] duration-700 ease-out ${
          introVisible
            ? "opacity-0 pointer-events-none translate-y-2 blur-[1px]"
            : "opacity-100 translate-y-0 blur-0"
        }`}
      >
        <section className="w-full max-w-[min(92vw,34rem)] card p-5 md:p-7 animate-slide-up">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 w-fit">
              <Image
                src="/brand-agendaku.svg"
                alt="Logo AGENDAKU"
                width={56}
                height={56}
                className="w-14 h-14 rounded-2xl shadow-float"
                priority
              />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-800">AGENDAKU</h1>
            <p className="text-sm text-slate-500 mt-1">
              Manajemen Kegiatan Kepala Sekolah
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl p-3">{error}</p>}

            <div>
              <label className="label">NIP / Email</label>
              <div className="relative">
                <IdCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  className="input pl-9"
                  placeholder="Masukkan NIP atau Email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  className="input pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              {loading ? "Memproses..." : "Masuk"}
            </button>

            <div className="pt-1 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary-600 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Halaman Awal
              </Link>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}

