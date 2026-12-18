"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AgendaDeleteButton({ agendaId }: { agendaId: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (deleting) return;
    if (!confirm("Hapus agenda ini beserta semua catatan dan implementasi kegiatannya?")) return;

    setDeleting(true);
    const supabase = createClient();

    const { error } = await supabase.from("agenda").delete().eq("id", agendaId);
    setDeleting(false);

    if (error) {
      alert(`Gagal menghapus agenda: ${error.message}`);
      return;
    }

    router.push("/agenda");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={deleting}
      className="btn-ghost text-red-500 text-xs font-semibold px-3 py-1.5 disabled:opacity-60"
      title="Hapus agenda"
      aria-label="Hapus agenda"
    >
      {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
      {deleting ? "Menghapus..." : "Hapus"}
    </button>
  );
}
