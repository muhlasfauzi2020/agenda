'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Save, Loader2, Edit3 } from 'lucide-react';
import type { Catatan } from '@/types';

export default function CatatanSection({
  agendaId,
  catatan,
}: {
  agendaId: string;
  catatan: Catatan | null;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [editing, setEditing] = useState(!catatan);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    ringkasan:    catatan?.ringkasan    ?? '',
    poin_penting: catatan?.poin_penting ?? '',
    keputusan:    catatan?.keputusan    ?? '',
  });

  async function handleSave() {
    setLoading(true);
    if (catatan?.id) {
      await supabase.from('catatan').update(form).eq('id', catatan.id);
    } else {
      await supabase.from('catatan').insert({ ...form, agenda_id: agendaId });
    }
    setLoading(false);
    setEditing(false);
    router.refresh();
  }

  if (!editing && catatan) {
    return (
      <div className="space-y-3">
        {catatan.ringkasan && <NoteField label="Ringkasan" value={catatan.ringkasan} />}
        {catatan.poin_penting && <NoteField label="Poin Penting" value={catatan.poin_penting} />}
        {catatan.keputusan && <NoteField label="Rencana Tindak Lanjut" value={catatan.keputusan} />}
        <button onClick={() => setEditing(true)} className="btn-ghost text-primary-600 text-xs -ml-1">
          <Edit3 className="w-3.5 h-3.5" /> Edit Catatan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Textarea label="Ringkasan" placeholder="Ringkasan singkat kegiatan..."
        value={form.ringkasan} onChange={v => setForm(f => ({ ...f, ringkasan: v }))} />
      <Textarea label="Poin Penting" placeholder="Poin-poin penting yang dibahas..."
        value={form.poin_penting} onChange={v => setForm(f => ({ ...f, poin_penting: v }))} />
      <Textarea label="Rencana Tindak Lanjut" placeholder="Rencana tindak lanjut yang akan dijalankan..."
        value={form.keputusan} onChange={v => setForm(f => ({ ...f, keputusan: v }))} />

      <div className="flex gap-2 pt-1">
        <button onClick={handleSave} disabled={loading} className="btn-primary flex-1">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Simpan Catatan
        </button>
        {catatan && (
          <button onClick={() => setEditing(false)} className="btn-secondary px-4">
            Batal
          </button>
        )}
      </div>
    </div>
  );
}

function NoteField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-500 mb-1">{label}</p>
      <p className="text-sm text-slate-700 leading-relaxed bg-surface-50 rounded-xl p-3">{value}</p>
    </div>
  );
}

function Textarea({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <textarea
        className="input min-h-[80px] resize-none"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={3}
      />
    </div>
  );
}
