"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, LogIn, IdCard, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  applyFavicon,
  DEFAULT_LOGO_PATH,
  getStoredLogoUrl,
  LOGO_UPDATED_EVENT,
} from "@/lib/branding";

export default function LoginPageClient() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [logoUrl, setLogoUrl] = useState<string>(DEFAULT_LOGO_PATH);

  useEffect(() => {
    const stored = getStoredLogoUrl();
    if (stored) {
      setLogoUrl(stored);
      applyFavicon(stored);
    }

    const onLogoUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ url: string | null }>;
      setLogoUrl(custom.detail?.url || DEFAULT_LOGO_PATH);
    };

    window.addEventListener(LOGO_UPDATED_EVENT, onLogoUpdated);
    return () => window.removeEventListener(LOGO_UPDATED_EVENT, onLogoUpdated);
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const cleanIdentifier = identifier.trim();

    if (!cleanIdentifier || !password.trim()) {
      setError("Username dan password wajib diisi.");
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
            ? "Username atau password salah."
            : signInError.message
        );
        return;
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      await new Promise((resolve) => setTimeout(resolve, 80));

      // Gunakan hard navigation agar cookie auth sudah terbaca server dan mencegah flicker loop.
      window.location.replace("/dashboard");
    } catch {
      setError("Gagal login. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100svh] flex flex-col">
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
        <section className="w-full max-w-md sm:max-w-lg card p-5 md:p-7">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt="Logo AGENDAKU"
              onError={() => {
                if (logoUrl !== DEFAULT_LOGO_PATH) setLogoUrl(DEFAULT_LOGO_PATH);
              }}
              className="w-14 h-14 rounded-2xl shadow-float object-contain bg-white p-1"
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
            <label className="label">Username</label>
            <div className="relative">
              <IdCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                className="input pl-9"
                placeholder="Masukkan Username"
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
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-primary-600"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Halaman Awal
            </Link>
          </div>
        </form>
        </section>
      </main>

      <footer className="border-t border-surface-100 bg-white/85">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex items-center justify-center text-center text-[11px] sm:text-xs text-slate-500">
          <span className="font-medium text-slate-600">
            © 2026 Mufazpedia. Seluruh hak cipta dilindungi.
          </span>
        </div>
      </footer>
    </div>
  );
}
