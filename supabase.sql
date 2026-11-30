-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Remplacez les deux e-mails (enseignant et élève) dans la fonction fd_allowed().

create table if not exists public.docs (
  path       text primary key,              -- ex. "chat/abc123", "config/main"
  col        text not null,                 -- collection : "chat", "config", ...
  data       jsonb not null default '{}'::jsonb,
  sort_key   double precision,              -- champ « at » ou « start » des données, pour le tri
  updated_at timestamptz not null default now()
);
create index if not exists docs_col_sort on public.docs (col, sort_key);

-- nécessaire pour recevoir les suppressions en temps réel
alter table public.docs replica identity full;

-- Sécurité : seuls vos deux comptes peuvent lire et écrire
alter table public.docs enable row level security;

create or replace function public.fd_allowed() returns boolean
language sql stable as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') in ('prof@exemple.com', 'salome@exemple.com')
$$;

drop policy if exists "fd read"   on public.docs;
drop policy if exists "fd insert" on public.docs;
drop policy if exists "fd update" on public.docs;
drop policy if exists "fd delete" on public.docs;
create policy "fd read"   on public.docs for select to authenticated using (public.fd_allowed());
create policy "fd insert" on public.docs for insert to authenticated with check (public.fd_allowed());
create policy "fd update" on public.docs for update to authenticated using (public.fd_allowed()) with check (public.fd_allowed());
create policy "fd delete" on public.docs for delete to authenticated using (public.fd_allowed());

-- Temps réel (chat, cours en direct, présence...)
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
