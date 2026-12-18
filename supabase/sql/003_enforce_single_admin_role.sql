-- Untuk database yang sudah terlanjur memakai role lama.
-- Menyamakan semua role menjadi 'admin' dan menambah guard constraint.

begin;

update public.users
set role = 'admin'
where role is distinct from 'admin';

alter table public.users
  drop constraint if exists users_role_single_admin;

alter table public.users
  add constraint users_role_single_admin
  check (role = 'admin');

commit;