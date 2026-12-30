-- BioTrack 2026–2029 Optional Supabase Schema
-- Mirrors all 18 local IndexedDB entity stores with strict Row Level Security (RLS).
-- Translated directly from the original Base44 entity RLS policy:
--   read/create/update/delete restricted to the authenticated owner (auth.uid() = user_id).

create extension if not exists pgcrypto;

-- Helper generator macro is expanded explicitly below for clean SQL portability.

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  tbl text;
  tables text[] := array[
    'app_settings',
    'subjects',
    'deadlines',
    'roadmap_tasks',
    'skills',
    'courses',
    'projects',
    'project_tasks',
    'internships',
    'research_contacts',
    'research_logs',
    'papers',
    'universities',
    'scholarships',
    'ielts_records',
    'study_sessions',
    'habits',
    'documents'
  ];
begin
  foreach tbl in array tables loop
    execute format($f$
      create table if not exists public.%I (
        id text primary key,
        user_id uuid not null references auth.users(id) on delete cascade,
        data jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );
    $f$, tbl);

    execute format('create index if not exists %I on public.%I (user_id, updated_at desc);', 'idx_' || tbl || '_user', tbl);
    execute format('alter table public.%I enable row level security;', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_select_own', tbl);
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id);', tbl || '_select_own', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_insert_own', tbl);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id);', tbl || '_insert_own', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_update_own', tbl);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl || '_update_own', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_delete_own', tbl);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id);', tbl || '_delete_own', tbl);

    execute format('drop trigger if exists %I on public.%I;', 'trg_' || tbl || '_updated', tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.handle_updated_at();', 'trg_' || tbl || '_updated', tbl);
  end loop;
end $$;

-- Private storage bucket for Document Vault (optional cloud attachments)
insert into storage.buckets (id, name, public)
values ('biotrack-vault', 'biotrack-vault', false)
on conflict (id) do nothing;

drop policy if exists "vault_select_own" on storage.objects;
create policy "vault_select_own" on storage.objects
  for select using (bucket_id = 'biotrack-vault' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "vault_insert_own" on storage.objects;
create policy "vault_insert_own" on storage.objects
  for insert with check (bucket_id = 'biotrack-vault' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "vault_delete_own" on storage.objects;
create policy "vault_delete_own" on storage.objects
  for delete using (bucket_id = 'biotrack-vault' and auth.uid()::text = (storage.foldername(name))[1]);
