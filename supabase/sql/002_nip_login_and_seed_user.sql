-- Dukungan login menggunakan NIP + pembuatan akun kepala sekolah
-- Jalankan script ini di Supabase SQL Editor.

begin;

-- 1. Fungsi lookup email berdasarkan NIP untuk proses login
create or replace function public.get_login_email_by_nip(p_nip text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_email text;
begin
  select au.email
  into v_email
  from public.users pu
  join auth.users au on au.id = pu.id
  where trim(pu.nip) = trim(p_nip)
    and au.deleted_at is null
  limit 1;

  return v_email;
end;
$$;

grant execute on function public.get_login_email_by_nip(text) to anon, authenticated;

-- 2. Buat akun user dengan NIP 197702142010011013 jika belum ada
do $$
declare
  v_user_id uuid;
  v_email text := '197702142010011013@agendaku.local';
  v_nip text := '197702142010011013';
  v_password text := 'Indrazar4#';
begin
  select id into v_user_id
  from auth.users
  where email = v_email
  limit 1;

  if v_user_id is null then
    v_user_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      timezone('utc', now()),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'name', 'Kepala Sekolah',
        'jabatan', 'Kepala Sekolah',
        'nip', v_nip,
        'nama_sekolah', ''
      ),
      timezone('utc', now()),
      timezone('utc', now()),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email),
      'email',
      v_user_id::text,
      timezone('utc', now()),
      timezone('utc', now()),
      timezone('utc', now())
    );
  end if;

  update public.users
  set
    nip = v_nip,
    jabatan = case when trim(jabatan) = '' then 'Kepala Sekolah' else jabatan end
  where id = v_user_id;
end
$$;

commit;
