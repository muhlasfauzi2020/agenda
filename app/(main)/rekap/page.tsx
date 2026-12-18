import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/supabase/auth';
import { redirect } from 'next/navigation';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, formatISO } from 'date-fns';
import RekapClient from '@/components/rekap/RekapClient';
import { KATEGORI_LABELS } from '@/lib/utils';
import type { Agenda, KategoriAgenda } from '@/types';

export const dynamic = 'force-dynamic';

type Filter = 'hari' | 'minggu' | 'bulan' | 'tahun';

function getRange(filter: Filter) {
  const now = new Date();
  switch (filter) {
    case 'hari':   return { start: startOfDay(now),  end: endOfDay(now) };
    case 'minggu': return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
    case 'tahun':  return { start: startOfYear(now), end: endOfYear(now) };
    default:       return { start: startOfMonth(now), end: endOfMonth(now) };
  }
}

export default async function RekapPage({ searchParams }: { searchParams: Promise<{ filter?: Filter }> }) {
  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) redirect('/auth/login');

  const params = await searchParams;
  const filter: Filter = params.filter ?? 'bulan';
  const { start, end } = getRange(filter);

  const { data: agendaList } = await supabase
    .from('agenda')
    .select('*')
    .eq('user_id', user.id)
    .gte('tanggal_mulai', formatISO(start))
    .lte('tanggal_mulai', formatISO(end))
    .order('tanggal_mulai', { ascending: false });

  const list = (agendaList ?? []) as Agenda[];

  const total   = list.length;
  const selesai = list.filter(a => a.status === 'completed').length;
  const belum   = total - selesai;

  const CATEGORIES: KategoriAgenda[] = ['rapat_sekolah', 'rapat_dinas', 'kegiatan_sekolah', 'kegiatan_eksternal'];
  const perKategori = CATEGORIES.map((k) => ({
    key: k,
    name: KATEGORI_LABELS[k],
    total: list.filter((a) => a.kategori === k).length,
    selesai: list.filter((a) => a.kategori === k && a.status === 'completed').length,
  })).filter((k) => k.total > 0);

  return (
    <div className="min-h-screen">
      <div className="page-header">
        <h1 className="font-display font-bold text-lg text-slate-800">Rekap Kegiatan</h1>
      </div>
      <RekapClient
        filter={filter}
        total={total}
        selesai={selesai}
        belum={belum}
        perKategori={perKategori}
        agendaList={list}
      />
    </div>
  );
}
