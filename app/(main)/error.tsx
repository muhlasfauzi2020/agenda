"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className="card max-w-md w-full text-center space-y-4 p-6">
        <div className="w-12 h-12 rounded-2xl bg-accent-50 text-accent-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-slate-800">
            Terjadi Kendala Memuat Halaman
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {error?.message || "Silakan coba muat ulang halaman atau kembali ke Dashboard."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <button type="button" onClick={reset} className="btn-primary text-xs sm:text-sm">
            <RefreshCw className="w-4 h-4" />
            Coba Lagi
          </button>
          <Link href="/dashboard" className="btn-secondary text-xs sm:text-sm">
            Ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
