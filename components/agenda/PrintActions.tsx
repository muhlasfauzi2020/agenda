"use client";

import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";

export default function PrintActions() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
      <Link href="/agenda" className="btn-secondary text-xs">
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Agenda
      </Link>
      <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
        <Printer className="w-3.5 h-3.5" />
        Cetak / Simpan PDF
      </button>
    </div>
  );
}

