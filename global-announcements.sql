-- Global announcement banner for every chat
create table if not exists public.global_announcements (
  id integer primary key check (id = 1),
  body text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.global_announcements enable row level security;
drop policy if exists "Anyone signed in can read global announcement" on public.global_announcements;
create policy "Anyone signed in can read global announcement" on public.global_announcements
  for select to authenticated using (true);
drop policy if exists "Announcement managers can publish global announcement" on public.global_announcements;
create policy "Announcement managers can publish global announcement" on public.global_announcements
  for all to authenticated
  using (public.has_nbchat_permission('manage_announcements'))
  with check (public.has_nbchat_permission('manage_announcements'));
grant select, insert, update, delete on table public.global_announcements to authenticated;

do $announcement_publication$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'global_announcements'
  ) then
    alter publication supabase_realtime add table public.global_announcements;
  end if;
end $announcement_publication$;
