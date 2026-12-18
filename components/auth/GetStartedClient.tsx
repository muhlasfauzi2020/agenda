import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  FolderKanban,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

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
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: FileSpreadsheet,
    title: "Rekap & Ekspor Cetak",
    description:
      "Cetak laporan resmi kepala sekolah atau ekspor data ke CSV dan Excel.",
    tone: "bg-sky-50 text-sky-600",
  },
];

const PREVIEW_ITEMS = [
  {
    title: "Rapat Koordinasi Kurikulum",
    time: "08:30 – 10:00 WIB",
    category: "Rapat Sekolah",
    status: "Selesai",
    statusClass: "bg-primary-50 text-primary-700",
    mobileHidden: false,
  },
  {
    title: "Evaluasi Program Semester",
    time: "13:00 – 14:30 WIB",
    category: "Kegiatan Sekolah",
    status: "Terjadwal",
    statusClass: "bg-accent-50 text-accent-700",
    mobileHidden: true,
  },
];

export default function GetStartedClient() {
  return (
    <div className="min-h-screen flex flex-col scroll-smooth">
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
        {/* HALAMAN 1: Hero & Ringkasan */}
        <section className="min-h-[calc(100svh-3.5rem)] sm:min-h-[calc(100svh-4rem)] flex items-center py-5 sm:py-10 lg:py-12">
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-7 space-y-3.5 sm:space-y-5 animate-slide-up">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 border border-primary-100 px-3 py-1 text-[11px] sm:text-xs font-semibold text-primary-700">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-primary-500" />
                  Aplikasi Digital Efektif Untuk Data Kegiatanku
                </div>

                <h1 className="font-display text-[1.65rem] sm:text-4xl lg:text-[2.75rem] font-bold text-slate-900 leading-[1.18] tracking-tight">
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

              {/* Right Preview Card */}
              <div className="lg:col-span-5 animate-slide-up animate-stagger-1">
                <div className="rounded-2xl sm:rounded-3xl bg-white border border-surface-200/80 shadow-card p-3.5 sm:p-5">
                  <div className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary-600 to-primary-500 p-3.5 sm:p-5 text-white relative overflow-hidden">
                    <div className="absolute -top-8 -right-8 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/10" />
                    <p className="text-[10px] sm:text-[11px] font-medium text-primary-100">
                      Ringkasan Hari Ini
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold mt-0.5">
                      AGENDAKU Dashboard
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-3 sm:mt-4">
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:py-2">
                        <p className="text-[10px] text-primary-100">Hari Ini</p>
                        <p className="font-display text-sm sm:text-base font-bold">3</p>
                      </div>
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:py-2">
                        <p className="text-[10px] text-primary-100">Minggu Ini</p>
                        <p className="font-display text-sm sm:text-base font-bold">11</p>
                      </div>
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:py-2">
                        <p className="text-[10px] text-primary-100">Selesai</p>
                        <p className="font-display text-sm sm:text-base font-bold">88%</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5">
                    {PREVIEW_ITEMS.map((item) => (
                      <div
                        key={item.title}
                        className={`rounded-xl sm:rounded-2xl border border-surface-100 bg-surface-50/60 p-2.5 sm:p-3 items-start justify-between gap-2.5 ${
                          item.mobileHidden ? "hidden sm:flex" : "flex"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-slate-500">
                            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                            <span>{item.time}</span>
                            <span>•</span>
                            <span className="truncate">{item.category}</span>
                          </div>
                        </div>
                        <span className={`badge shrink-0 ${item.statusClass}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-surface-100 flex items-center justify-between text-[11px] sm:text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 text-primary-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-500" />
                      Tersinkron Otomatis
                    </span>
                    <span>PWA Ready</span>
                  </div>
                </div>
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
  );
}
