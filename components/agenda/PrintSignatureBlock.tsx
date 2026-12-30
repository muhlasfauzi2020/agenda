"use client";

import { useState } from "react";

export default function PrintSignatureBlock({
  nama,
  jabatan,
  nip,
  tanggalCetak,
  signatureUrl,
}: {
  nama: string;
  jabatan: string;
  nip: string;
  tanggalCetak: string;
  signatureUrl?: string | null;
}) {
  const [signatureError, setSignatureError] = useState(false);
  const showSignature = Boolean(signatureUrl) && !signatureError;

  return (
    <section className="pt-6 flex justify-end break-inside-avoid">
      <div className="w-64 text-xs text-slate-900 space-y-1">
        <p>{tanggalCetak}</p>
        <p>{jabatan || "Kepala Sekolah"},</p>
        {showSignature ? (
          <div className="py-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={signatureUrl!}
              alt="Tanda tangan barcode digital"
              loading="eager"
              className="h-16 max-w-[180px] object-contain object-left"
              onError={() => setSignatureError(true)}
            />
          </div>
        ) : (
          <div className="h-16" />
        )}
        <p className="font-bold underline">{nama}</p>
        <p>NIP. {nip}</p>
      </div>
    </section>
  );
}
