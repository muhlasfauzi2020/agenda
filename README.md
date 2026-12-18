# AGENDAKU (Next.js App Router)

Project ini sudah dirapikan menjadi struktur Next.js agar lebih mudah dikembangkan sebagai aplikasi agenda kepala sekolah.

## Ringkasan Analisis Awal

Sebelum dirapikan, source code berada di root folder sebagai file lepas (`.tsx`) tanpa fondasi project Next.js standar seperti:

- `package.json`
- `app/` (App Router)
- `lib/`, `types/`, `hooks/`
- konfigurasi TypeScript, Tailwind, PostCSS, middleware

Namun logika aplikasinya sudah jelas dan siap dipindahkan karena sudah memakai pola Next.js dan Supabase:

- route-style component (`dashboard`, `agenda`, `profil`, `rekap`)
- import alias `@/`
- server/client component campuran
- integrasi auth + data Supabase
- PWA (`manifest.json`, `sw.js`)

## Struktur Project Sekarang

```txt
app/
  layout.tsx
  page.tsx
  globals.css
  auth/login/page.tsx
  (main)/
    layout.tsx
    dashboard/page.tsx
    agenda/page.tsx
    agenda/tambah/page.tsx
    agenda/[id]/page.tsx
    agenda/[id]/edit/page.tsx
    profil/page.tsx
    rekap/page.tsx

components/
  agenda/
  layout/
  profil/
  rekap/
  providers/

hooks/
  usePWA.ts

lib/
  utils.ts
  supabase/
    client.ts
    server.ts
    middleware.ts

types/
  index.ts

public/
  manifest.json
  sw.js
  icons/

supabase/sql/
  001_init_schema_and_rls.sql
  002_backfill_existing_users.sql
  003_enforce_single_admin_role.sql
  004_add_users_profile_fields.sql
  005_revise_agenda_categories.sql

middleware.ts
next.config.ts
tsconfig.json
tailwind.config.ts
postcss.config.mjs
.env.example
```

## Menjalankan Project

1. Install dependency

```bash
npm install
```

2. Salin env

```bash
cp .env.example .env.local
```

Lalu isi:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. Siapkan database Supabase

- Buka **Supabase SQL Editor**.
- Jalankan file: `supabase/sql/001_init_schema_and_rls.sql`.
- Jika project sudah punya akun user sebelumnya, lanjutkan: `supabase/sql/002_backfill_existing_users.sql`.
- Jika sebelumnya sudah pakai role lama (mis. `kepala sekolah`), jalankan juga: `supabase/sql/003_enforce_single_admin_role.sql`.
- Jika tabel `users` lama belum punya kolom profil tambahan, jalankan: `supabase/sql/004_add_users_profile_fields.sql`.
- Jika ingin migrasi kategori lama (`internal/eksternal/rapat/lainnya`) ke kategori terbaru, jalankan: `supabase/sql/005_revise_agenda_categories.sql`.

Script utama (`001`) akan membuat:

- tabel inti: `users`, `agenda`, `catatan`, `tindak_lanjut`, `dokumentasi`
- enum status/kategori
- trigger `updated_at`
- auto-create profil user dari `auth.users`
- RLS policy tabel
- bucket storage + policy: `undangan`, `dokumentasi`

4. Jalankan dev server

```bash
npm run dev
```

## Catatan

- Ikon PWA sementara sudah dibuat di `public/icons` (placeholder) agar manifest valid.
- Sebelum rilis, sebaiknya ganti dengan ikon final branding sekolah.
