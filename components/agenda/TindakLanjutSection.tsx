'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Plus, Check, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { formatTanggal } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { TindakLanjut, StatusTindakLanjut } from '@/types';

export default function TindakLanjutSection({
  agendaId,
  items,
}: {
  agendaId: string;
  items: TindakLanjut[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [adding, setAdding] = useState(false);
  const [deskripsi, setDeskripsi] = useState('');
  const [deadline, setDeadline] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  async function handleAdd() {
    if (!deskripsi.trim()) return;
    setLoading(true);
    await supabase.from('tindak_lanjut').insert({
      agenda_id: agendaId,
      deskripsi: deskripsi.trim(),
      deadline: deadline || null,
      status: 'pending',
    });
    setDeskripsi('');
    setDeadline('');
    setAdding(false);
    setLoading(false);
    router.refresh();
  }

  async function toggleStatus(item: TindakLanjut) {
    setActionId(item.id);
    const next: StatusTindakLanjut = item.status === 'done' ? 'pending' : 'done';
    await supabase.from('tindak_lanjut').update({ status: next }).eq('id', item.id);
    setActionId(null);
    router.refresh();
  }

  async function handleDelete(id: string) {
    setActionId(id);
    await supabase.from('tindak_lanjut').delete().eq('id', id);
    setActionId(null);
    router.refresh();
  }

  return (
    <div className="space-y-2.5">
      {items.length === 0 && !adding && (
        <p className="text-sm text-slate-400 py-2">Belum ada implementasi kegiatan</p>
      )}

      {items.map(item => {
        const isOverdue = item.deadline && item.status === 'pending' && new Date(item.deadline) < new Date();
        return (
          <div key={item.id} className={cn(
            'flex items-start gap-3 p-3 rounded-xl border',
            item.status === 'done' ? 'bg-primary-50 border-primary-100' : 'bg-surface-50 border-surface-100'
          )}>
            <button
              onClick={() => toggleStatus(item)}
              disabled={actionId === item.id}
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all',
                item.status === 'done'
                  ? 'bg-primary-500 border-primary-500'
                  : 'border-slate-300 hover:border-primary-400'
              )}
            >
              {actionId === item.id
                ? <Loader2 className="w-3 h-3 animate-spin text-primary-500" />
                : item.status === 'done' && <Check className="w-3 h-3 text-white" />
              }
            </button>

            <div className="flex-1 min-w-0">
              <p className={cn(
                'text-sm leading-snug',
                item.status === 'done' ? 'text-slate-500' : 'text-slate-700'
              )}>
                {item.deskripsi}
              </p>
              {item.deadline && (
                <div className={cn('flex items-center gap-1 mt-1 text-xs', isOverdue ? 'text-red-500' : 'text-slate-400')}>
                  {isOverdue && <AlertCircle className="w-3 h-3" />}
                  {formatTanggal(item.deadline, 'd MMM yyyy')}
                </div>
              )}
            </div>

            <button
              onClick={() => handleDelete(item.id)}
              disabled={actionId === item.id}
              className="text-slate-300 hover:text-red-400 transition-colors p-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {adding ? (
        <div className="border border-primary-200 rounded-xl p-3 space-y-2.5 bg-primary-50/50">
          <input
            type="text"
            className="input bg-white"
            placeholder="Deskripsi implementasi kegiatan..."
            value={deskripsi}
            onChange={e => setDeskripsi(e.target.value)}
            autoFocus
          />
          <div>
            <label className="label text-xs">Deadline (opsional)</label>
            <input type="date" className="input bg-white" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAdd} disabled={loading || !deskripsi.trim()} className="btn-primary flex-1 py-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Tambah
            </button>
            <button onClick={() => setAdding(false)} className="btn-secondary px-4 py-2">Batal</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="btn-ghost text-primary-600 text-sm -ml-1 mt-1">
          <Plus className="w-4 h-4" /> Tambah Implementasi Kegiatan
        </button>
      )}
    </div>
  );
}
