-- ============================================================================
-- 0017 — Study visibility flags, mutable content slugs, and note-images bucket
-- ============================================================================

-- 1. Study visibility flags (separate from public `visibility`, so finished
--    courses/decks remain readable on /@handle while hidden from the owner's
--    active study queue).
alter table courses
  add column if not exists study_active boolean not null default true;

alter table decks
  add column if not exists study_active boolean not null default true;

grant update (study_active) on courses to authenticated;
grant update (study_active) on decks to authenticated;

-- 2. Allow content slugs (courses, notes, decks) to update when renamed.
--    profiles_slug_immutable stays in place.
drop trigger if exists courses_slug_immutable on courses;
drop trigger if exists notes_slug_immutable on notes;
drop trigger if exists decks_slug_immutable on decks;

grant update (slug) on courses to authenticated;
grant update (slug) on notes to authenticated;
grant update (slug) on decks to authenticated;

-- 3. Public storage bucket for pasted note & card images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'note-images',
  'note-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'note_images_public_read'
  ) then
    create policy note_images_public_read on storage.objects
      for select to anon, authenticated
      using (bucket_id = 'note-images');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'note_images_insert_own'
  ) then
    create policy note_images_insert_own on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'note-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'note_images_delete_own'
  ) then
    create policy note_images_delete_own on storage.objects
      for delete to authenticated
      using (
        bucket_id = 'note-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;
