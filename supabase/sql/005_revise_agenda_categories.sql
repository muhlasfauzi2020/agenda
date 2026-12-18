-- Revisi kategori agenda: migrate old enum values to new canonical values.
-- Mapping:
-- internal  -> rapat_sekolah
-- eksternal -> rapat_dinas
-- rapat     -> kegiatan_sekolah
-- lainnya   -> kegiatan_eksternal

begin;

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public' and table_name = 'agenda'
  ) and exists (
    select 1
    from pg_type
    where typname = 'agenda_category'
  ) then

    if exists (
      select 1
      from pg_enum e
      join pg_type t on t.oid = e.enumtypid
      where t.typname = 'agenda_category'
        and e.enumlabel in ('internal', 'eksternal', 'rapat', 'lainnya')
    ) then
      if not exists (select 1 from pg_type where typname = 'agenda_category_new') then
        create type public.agenda_category_new as enum (
          'rapat_sekolah',
          'rapat_dinas',
          'kegiatan_sekolah',
          'kegiatan_eksternal'
        );
      end if;

      alter table public.agenda
        alter column kategori drop default;

      alter table public.agenda
        alter column kategori type public.agenda_category_new
        using (
          case kategori::text
            when 'internal' then 'rapat_sekolah'
            when 'eksternal' then 'rapat_dinas'
            when 'rapat' then 'kegiatan_sekolah'
            when 'lainnya' then 'kegiatan_eksternal'
            else 'kegiatan_sekolah'
          end
        )::public.agenda_category_new;

      drop type public.agenda_category;
      alter type public.agenda_category_new rename to agenda_category;
    end if;

    alter table public.agenda
      alter column kategori set default 'kegiatan_sekolah'::public.agenda_category;
  end if;
end
$$;

commit;
