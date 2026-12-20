# AGENDAKU (Next.js App Router)

Aplikasi agenda kepala sekolah berbasis **Next.js App Router**, **Tailwind CSS**, dan **Supabase** (Auth, PostgreSQL + RLS, dan Storage), siap PWA dan deployment di **Vercel**.

## Struktur Project

```txt
app/
  layout.tsx
  page.tsx
  globals.css
  auth/login/page.tsx
  agenda/print/page.tsx
  api/agenda/export/route.ts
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
  auth/
  layout/
  profil/
  providers/
  rekap/

hooks/
  usePWA.ts

lib/
  upload-compression.ts
  utils.ts
  supabase/
    auth.ts
    client.ts
    middleware.ts
    server.ts

public/
  brand-agendaku.svg
  manifest.json
  sw.js
  icons/

supabase/sql/
  001_init_schema_and_rls.sql

middleware.ts
next.config.ts
tsconfig.json
tailwind.config.ts
postcss.config.mjs
```

## Menjalankan Project

1. Install dependency:

```bash
npm install
```

2. Buat file `.env.local` di root project dan isi variabel Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

3. Siapkan database Supabase:
   - Buka **Supabase SQL Editor** pada project Anda.
   - Jalankan file [supabase/sql/001_init_schema_and_rls.sql](supabase/sql/001_init_schema_and_rls.sql).
   - Script ini akan membuat tabel (`users`, `agenda`, `catatan`, `tindak_lanjut`, `dokumentasi`), enum, trigger `updated_at` & auto-create profil user dari `auth.users`, RLS policy, serta bucket storage (`undangan`, `dokumentasi`).

4. Jalankan dev server:

```bash
npm run dev
```

## Verifikasi & Deploy ke Vercel

- Jalankan pengecekan tipe dan build produksi lokal:

```bash
npm run typecheck
npm run build
```

- Di **Vercel**, pastikan **Framework Preset** diset ke **Next.js** dan tambahkan `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sebagai Environment Variables standar (bukan *Sensitive*). Jika membutuhkan akses admin di sisi server, simpan `SUPABASE_SECRET_KEY` sebagai *Sensitive* (tanpa prefix `NEXT_PUBLIC_`).
