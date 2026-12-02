-- Persistent global Jollyvision toggle
create table if not exists public.nbchat_jollyvision (
  id integer primary key check (id = 1),
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.nbchat_jollyvision (id,enabled)
values (1,false)
on conflict (id) do nothing;

alter table public.nbchat_jollyvision enable row level security;
drop policy if exists "Signed-in users can read Jollyvision state" on public.nbchat_jollyvision;
create policy "Signed-in users can read Jollyvision state"
  on public.nbchat_jollyvision for select to authenticated using (true);
drop policy if exists "Admins can manage Jollyvision state" on public.nbchat_jollyvision;
create policy "Admins can manage Jollyvision state"
  on public.nbchat_jollyvision for all to authenticated
  using (public.has_nbchat_permission('manage_announcements'))
  with check (public.has_nbchat_permission('manage_announcements'));
grant select, insert, update, delete on public.nbchat_jollyvision to authenticated;

do $jollyvision_publication$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime'
      and schemaname='public'
      and tablename='nbchat_jollyvision'
  ) then
    alter publication supabase_realtime add table public.nbchat_jollyvision;
  end if;
end $jollyvision_publication$;
