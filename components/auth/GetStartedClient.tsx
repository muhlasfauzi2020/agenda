import Image from "next/image";
import Link from "next/link";
import {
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
      "Kelola rapat sekolah, rapat dinas, hingga kegiatan eksternal lengkap dengan waktu, lokasi, dan status.",
    tone: "bg-primary-50 text-primary-600",
  },
  {
    icon: ClipboardList,
    title: "Catatan & Tindak Lanjut",
    description:
      "Simpan ringkasan rapat, poin penting, dan pantau tenggat tindak lanjut agar setiap keputusan berjalan.",
    tone: "bg-accent-50 text-accent-600",
  },
  {
    icon: FolderKanban,
    title: "Dokumentasi & Undangan",
    description:
      "Unggah surat undangan dan foto dokumentasi kegiatan langsung di dalam masing-masing agenda.",
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: FileSpreadsheet,
    title: "Rekap & Ekspor Siap Cetak",
    description:
      "Cetak laporan resmi beridentitas kepala sekolah atau ekspor data ke format CSV dan Excel kapan saja.",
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
  },
  {
    title: "Evaluasi Program Semester",
    time: "13:00 – 14:30 WIB",
    category: "Kegiatan Sekolah",
    status: "Terjadwal",
    statusClass: "bg-accent-50 text-accent-700",
  },
];

export default function GetStartedClient() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-surface-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <Image
              src="/brand-agendaku.svg"
              alt="Logo AGENDAKU"
              width={40}
              height={40}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-card shrink-0"
              priority
            />
            <div className="min-w-0">
              <span className="block font-display font-bold text-base sm:text-lg text-slate-800 leading-tight">
                AGENDAKU
              </span>
              <span className="block text-[11px] text-slate-500 truncate">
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
            <Link href="/auth/login" className="btn-primary text-xs sm:text-sm px-3.5 sm:px-4 py-2">
              Masuk
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6 animate-slide-up">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 border border-primary-100 px-3.5 py-1.5 text-xs font-semibold text-primary-700">
                  <span className="w-2 h-2 rounded-full bg-primary-500" />
                  Aplikasi Digital Efektif Untuk Data Kegiatanku
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-slate-900 leading-[1.18] tracking-tight">
                  Kelola Agenda, Catatan &amp; Tindak Lanjut dalam{" "}
                  <span className="text-primary-600">Satu Ruang</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Dirancang khusus untuk kepala sekolah—mencatat jadwal rapat,
                  mendokumentasikan kegiatan, memantau tindak lanjut, hingga
                  mencetak rekap laporan secara cepat dan terstruktur.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link
                    href="/auth/login"
                    className="btn-primary py-3 px-6 text-sm sm:text-base justify-center"
                  >
                    Mulai Sekarang
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#fitur"
                    className="btn-secondary py-3 px-5 text-sm sm:text-base justify-center"
                  >
                    Lihat Fitur Utama
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary-500 shrink-0" />
                    <span>Login Praktis via NIP</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-primary-500 shrink-0" />
                    <span>Ekspor PDF, CSV &amp; Excel</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-primary-500 shrink-0" />
                    <span>Responsif Laptop &amp; Mobile</span>
                  </div>
                </div>
              </div>

              {/* Right Preview Card */}
              <div className="lg:col-span-5 animate-slide-up animate-stagger-1">
                <div className="relative rounded-3xl bg-white border border-surface-200/80 shadow-card p-4 sm:p-5">
                  {/* Mini Dashboard Header */}
                  <div className="rounded-2xl bg-gradient-to-br from-primary-600 to-primary-500 p-4 sm:p-5 text-white relative overflow-hidden">
                    <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/10" />
                    <p className="text-[11px] font-medium text-primary-100">
                      Ringkasan Hari Ini
                    </p>
                    <p className="font-display text-lg sm:text-xl font-bold mt-0.5">
                      AGENDAKU Dashboard
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-2">
                        <p className="text-[10px] text-primary-100">Hari Ini</p>
                        <p className="font-display text-base font-bold">3</p>
                      </div>
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-2">
                        <p className="text-[10px] text-primary-100">Minggu Ini</p>
                        <p className="font-display text-base font-bold">11</p>
                      </div>
                      <div className="rounded-xl bg-white/15 backdrop-blur-sm px-2.5 py-2">
                        <p className="text-[10px] text-primary-100">Selesai</p>
                        <p className="font-display text-base font-bold">88%</p>
                      </div>
                    </div>
                  </div>

                  {/* Mini Agenda List */}
                  <div className="mt-4 space-y-2.5">
                    {PREVIEW_ITEMS.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-surface-100 bg-surface-50/60 p-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{item.time}</span>
                            <span>•</span>
                            <span>{item.category}</span>
                          </div>
                        </div>
                        <span className={`badge shrink-0 ${item.statusClass}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Bottom Status Bar */}
                  <div className="mt-3 pt-3 border-t border-surface-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 text-primary-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-primary-500" />
                      Tersinkron Otomatis
                    </span>
                    <span>PWA Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="fitur" className="py-10 sm:py-14 bg-white/70 border-y border-surface-100">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-7 sm:mb-9">
              <p className="section-title mb-1.5">Fitur Utama</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Semua kebutuhan agenda kerja dalam satu aplikasi
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="card hover:border-primary-200 transition-colors flex flex-col"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 ${feature.tone}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-semibold text-base text-slate-800">
                      {feature.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section className="py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-br from-primary-600 to-primary-500 px-6 py-8 sm:px-10 sm:py-10 text-white shadow-float flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-xl">
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  Siap mengelola agenda sekolah lebih rapi?
                </h2>
                <p className="text-xs sm:text-sm text-primary-100 mt-1.5 leading-relaxed">
                  Masuk menggunakan NIP dan password Anda untuk mulai mencatat
                  kegiatan dan memantau tindak lanjut.
                </p>
              </div>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-primary-700 font-semibold text-sm px-5 py-3 shadow-card hover:bg-primary-50 active:scale-[0.99] transition-all shrink-0"
              >
                Masuk ke Halaman Login
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-100 bg-white/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">
            AGENDAKU — Manajemen Kegiatan Kepala Sekolah
          </span>
          <span>Siap digunakan di Laptop &amp; Mobile</span>
        </div>
      </footer>
    </div>
  );
}
