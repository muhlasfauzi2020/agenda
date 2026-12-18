"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  FileSpreadsheet,
  FolderKanban,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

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

const FEATURES = [
  {
    icon: CalendarCheck2,
    title: "Penjadwalan Terstruktur",
    description:
      "Kelola rapat sekolah, dinas, dan kegiatan eksternal lengkap dengan waktu & status.",
    tone: "bg-primary-50 text-primary-600",
  },
  {
    icon: ClipboardList,
    title: "Catatan & Tindak Lanjut",
    description:
      "Simpan ringkasan rapat serta pantau tenggat tindak lanjut agar tuntas tepat waktu.",
    tone: "bg-accent-50 text-accent-600",
  },
  {
    icon: FolderKanban,
    title: "Dokumentasi & Undangan",
    description:
      "Unggah surat undangan dan foto dokumentasi langsung di dalam tiap agenda.",
    tone: "bg-cyan-50 text-cyan-700",
  },
  {
    icon: FileSpreadsheet,
    title: "Rekap & Ekspor Cetak",
    description:
      "Cetak laporan resmi kepala sekolah atau ekspor data ke CSV dan Excel.",
    tone: "bg-sky-50 text-sky-600",
  },
];

function AgendaIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[21rem] sm:max-w-[26rem] lg:max-w-none select-none">
      <div className="absolute inset-4 rounded-full bg-primary-200/40 blur-3xl -z-10 animate-pulse" />
      <svg
        viewBox="0 0 480 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto drop-shadow-[0_18px_36px_rgba(13,148,136,0.16)]"
        role="img"
        aria-label="Ilustrasi Digital Agenda Kepala Sekolah"
      >
        {/* Background Soft Blob */}
        <rect x="28" y="34" width="424" height="332" rx="36" fill="#F0FDFA" stroke="#CCFBF1" strokeWidth="2" />
        <circle cx="404" cy="94" r="46" fill="#99F6E4" fillOpacity="0.4" />
        <circle cx="86" cy="316" r="34" fill="#5EEAD4" fillOpacity="0.28" />

        {/* Main Agenda Board / Calendar Card */}
        <rect x="74" y="62" width="308" height="276" rx="26" fill="white" stroke="#CCFBF1" strokeWidth="2" />
        {/* Calendar Header */}
        <path
          d="M74 88C74 73.6406 85.6406 62 100 62H356C370.359 62 382 73.6406 382 88V122H74V88Z"
          fill="url(#toscaGrad)"
        />
        {/* Calendar Binding Rings */}
        <rect x="128" y="46" width="14" height="30" rx="7" fill="#0F766E" />
        <rect x="221" y="46" width="14" height="30" rx="7" fill="#0F766E" />
        <rect x="314" y="46" width="14" height="30" rx="7" fill="#0F766E" />

        {/* Header Title Bars */}
        <rect x="102" y="84" width="124" height="12" rx="6" fill="white" fillOpacity="0.92" />
        <rect x="102" y="102" width="76" height="8" rx="4" fill="#CCFBF1" fillOpacity="0.85" />
        <circle cx="344" cy="94" r="14" fill="white" fillOpacity="0.22" />
        <path d="M338 94L342.5 98.5L351 90" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

        {/* Agenda Row 1 (Completed) */}
        <rect x="98" y="144" width="260" height="52" rx="14" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="1.5" />
        <circle cx="122" cy="170" r="12" fill="#0D9488" />
        <path d="M117 170L120.5 173.5L127.5 166.5" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="146" y="159" width="132" height="10" rx="5" fill="#134E4A" />
        <rect x="146" y="175" width="84" height="7" rx="3.5" fill="#5EEAD4" />
        <rect x="302" y="161" width="42" height="18" rx="9" fill="#CCFBF1" />

        {/* Agenda Row 2 (Planned) */}
        <rect x="98" y="208" width="260" height="52" rx="14" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="122" cy="234" r="12" fill="#FFF7ED" stroke="#F97316" strokeWidth="2" />
        <circle cx="122" cy="234" r="4" fill="#F97316" />
        <rect x="146" y="223" width="118" height="10" rx="5" fill="#334155" />
        <rect x="146" y="239" width="96" height="7" rx="3.5" fill="#CBD5E1" />
        <rect x="302" y="225" width="42" height="18" rx="9" fill="#FFEDD5" />

        {/* Agenda Row 3 (Note) */}
        <rect x="98" y="272" width="260" height="44" rx="12" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="114" y="287" width="16" height="14" rx="4" fill="#0D9488" fillOpacity="0.2" />
        <rect x="142" y="288" width="144" height="10" rx="5" fill="#64748B" fillOpacity="0.45" />

        {/* Floating Clock Badge (Top Right) */}
        <g>
          <rect x="328" y="114" width="108" height="66" rx="18" fill="white" stroke="#CCFBF1" strokeWidth="2" />
          <circle cx="356" cy="147" r="14" fill="#0D9488" fillOpacity="0.14" />
          <path d="M356 140V147L361 150" stroke="#0D9488" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="378" y="138" width="42" height="8" rx="4" fill="#0F766E" />
          <rect x="378" y="151" width="30" height="6" rx="3" fill="#94A3B8" />
        </g>

        {/* Floating Checklist / Document Card (Bottom Right) */}
        <g>
          <rect x="312" y="246" width="122" height="86" rx="20" fill="#0F766E" />
          <rect x="330" y="266" width="54" height="9" rx="4.5" fill="white" fillOpacity="0.95" />
          <rect x="330" y="283" width="82" height="7" rx="3.5" fill="#99F6E4" fillOpacity="0.85" />
          <rect x="330" y="297" width="66" height="7" rx="3.5" fill="#99F6E4" fillOpacity="0.65" />
          <circle cx="408" cy="268" r="10" fill="#2DD4BF" />
          <path d="M404 268L407 271L412.5 265.5" stroke="#0F3D3A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        <defs>
          <linearGradient id="toscaGrad" x1="74" y1="62" x2="382" y2="122" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0F766E" />
            <stop offset="1" stopColor="#0D9488" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export default function GetStartedClient() {
  const fadeTimerRef = useRef<number | null>(null);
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

    const guardTimer = window.setTimeout(() => {
      setIntroPhase((current) => (current === "playing" ? "hidden" : current));
    }, INTRO_MAX_WAIT_MS);

    return () => window.clearTimeout(guardTimer);
  }, [introPhase]);

  const introVisible = introPhase === "playing" || introPhase === "fading";
  const introFading = introPhase === "fading";

  return (
    <>
      {introVisible && (
        <CinematicAgendaIntro mode="open" fadeOut={introFading} onComplete={handleIntroComplete} />
      )}

      <div
        className={`min-h-screen flex flex-col scroll-smooth transition-[opacity,transform,filter] duration-700 ease-out ${
          introVisible
            ? "opacity-0 pointer-events-none translate-y-2 blur-[1px]"
            : "opacity-100 translate-y-0 blur-0"
        }`}
      >
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-surface-100">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <Image
                src="/brand-agendaku.svg"
                alt="Logo AGENDAKU"
                width={40}
                height={40}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl shadow-card shrink-0"
                priority
              />
              <div className="min-w-0">
                <span className="block font-display font-bold text-sm sm:text-lg text-slate-800 leading-tight">
                  AGENDAKU
                </span>
                <span className="block text-[10px] sm:text-[11px] text-slate-500 truncate">
                  Agenda Kepala Sekolah
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <a
                href="#fitur"
                className="hidden sm:inline-flex text-sm font-medium text-slate-600 hover:text-primary-600 px-3 py-2 rounded-xl transition-colors"
              >
                Fitur
              </a>
              <Link
                href="/auth/login"
                className="btn-primary text-xs sm:text-sm px-3.5 sm:px-4 py-2"
              >
                Masuk
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* HALAMAN 1: Hero & Ilustrasi Agenda */}
          <section className="min-h-[calc(100svh-3.5rem)] sm:min-h-[calc(100svh-4rem)] flex items-center py-4 sm:py-10 lg:py-12">
            <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
                {/* Left Copy */}
                <div className="lg:col-span-6 space-y-3 sm:space-y-5 animate-slide-up">
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 border border-primary-100 px-3 py-1 text-[11px] sm:text-xs font-semibold text-primary-700">
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-primary-500" />
                    Aplikasi Digital Efektif Untuk Data Kegiatanku
                  </div>

                  <h1 className="font-display text-[1.6rem] sm:text-4xl lg:text-[2.65rem] font-bold text-slate-900 leading-[1.18] tracking-tight">
                    Kelola Agenda, Catatan &amp; Tindak Lanjut dalam{" "}
                    <span className="text-primary-600">Satu Ruang</span>
                  </h1>

                  <p className="text-xs sm:text-base text-slate-600 leading-relaxed max-w-xl">
                    Dirancang untuk kepala sekolah—mencatat jadwal rapat,
                    mendokumentasikan kegiatan, memantau tindak lanjut, hingga
                    mencetak rekap laporan secara cepat dan terstruktur.
                  </p>

                  <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-0.5">
                    <Link
                      href="/auth/login"
                      className="btn-primary py-2.5 sm:py-3 px-4 sm:px-6 text-xs sm:text-base justify-center"
                    >
                      Mulai Sekarang
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </Link>
                    <a
                      href="#fitur"
                      className="btn-secondary py-2.5 sm:py-3 px-3.5 sm:px-5 text-xs sm:text-base justify-center"
                    >
                      Lihat Fitur
                      <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] sm:text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-500 shrink-0" />
                      <span>Login via NIP</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-500 shrink-0" />
                      <span>Ekspor PDF &amp; Excel</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-500 shrink-0" />
                      <span>Laptop &amp; Mobile</span>
                    </div>
                  </div>
                </div>

                {/* Right Agenda Illustration */}
                <div className="lg:col-span-6 animate-slide-up animate-stagger-1">
                  <AgendaIllustration />
                </div>
              </div>
            </div>
          </section>

          {/* HALAMAN 2: Fitur Utama, CTA Akhir & Footer */}
          <section
            id="fitur"
            className="min-h-[calc(100svh-3.5rem)] sm:min-h-[calc(100svh-4rem)] flex flex-col justify-between bg-white/75 border-t border-surface-100 pt-6 sm:pt-12"
          >
            <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-center gap-5 sm:gap-8 pb-6 sm:pb-10">
              <div>
                <p className="section-title mb-1">Fitur Utama</p>
                <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900">
                  Semua kebutuhan agenda kerja dalam satu aplikasi
                </h2>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
                {FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={feature.title}
                      className="card p-3 sm:p-5 hover:border-primary-200 transition-colors flex flex-col"
                    >
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center mb-2.5 sm:mb-3.5 ${feature.tone}`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <h3 className="font-display font-semibold text-xs sm:text-base text-slate-800 leading-snug">
                        {feature.title}
                      </h3>
                      <p className="text-[11px] sm:text-sm text-slate-500 mt-1 sm:mt-1.5 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Bottom CTA Banner */}
              <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-primary-600 to-primary-500 p-5 sm:px-10 sm:py-9 text-white shadow-float flex flex-col md:flex-row md:items-center md:justify-between gap-4 sm:gap-6">
                <div className="max-w-xl">
                  <h2 className="font-display text-lg sm:text-2xl font-bold">
                    Siap mengelola agenda sekolah lebih rapi?
                  </h2>
                  <p className="text-xs sm:text-sm text-primary-100 mt-1 leading-relaxed">
                    Masuk menggunakan NIP dan password Anda untuk mulai mencatat
                    kegiatan dan memantau tindak lanjut.
                  </p>
                </div>
                <Link
                  href="/auth/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-primary-700 font-semibold text-xs sm:text-sm px-5 py-2.5 sm:py-3 shadow-card hover:bg-primary-50 active:scale-[0.99] transition-all shrink-0"
                >
                  Masuk ke Halaman Login
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <footer className="border-t border-surface-100 bg-white/85">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500">
                <span className="font-medium text-slate-600">
                  AGENDAKU — Manajemen Kegiatan Kepala Sekolah
                </span>
                <span>Siap digunakan di Laptop &amp; Mobile</span>
              </div>
            </footer>
          </section>
        </main>
      </div>
    </>
  );
}
