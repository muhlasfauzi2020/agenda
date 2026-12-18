-- Opsional: sinkronkan user lama dari auth.users ke public.users
-- Jalankan setelah 001_init_schema_and_rls.sql jika project sudah punya akun user.

begin;

insert into public.users (id, name, role, jabatan, nip, nama_sekolah)
select
  au.id,
  coalesce(au.raw_user_meta_data ->> 'name', split_part(coalesce(au.email, ''), '@', 1), 'Pengguna') as name,
  'admin' as role,
  coalesce(au.raw_user_meta_data ->> 'jabatan', '') as jabatan,
  coalesce(au.raw_user_meta_data ->> 'nip', '') as nip,
  coalesce(au.raw_user_meta_data ->> 'nama_sekolah', '') as nama_sekolah
from auth.users au
on conflict (id) do nothing;

commit;
