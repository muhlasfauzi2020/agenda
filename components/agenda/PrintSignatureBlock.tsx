export default function PrintSignatureBlock({
  nama,
  jabatan,
  nip,
  tanggalCetak,
}: {
  nama: string;
  jabatan: string;
  nip: string;
  tanggalCetak: string;
}) {
  return (
    <section className="pt-6 flex justify-end break-inside-avoid">
      <div className="w-64 text-xs text-slate-900 space-y-1">
        <p>{tanggalCetak}</p>
        <p>{jabatan || "Kepala Sekolah"},</p>
        <div className="h-16" />
        <p className="font-bold underline">{nama}</p>
        <p>NIP. {nip}</p>
      </div>
    </section>
  );
}
