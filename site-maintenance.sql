-- NBChat site maintenance controls v0.4.19. Run once in Supabase SQL Editor.
create table if not exists public.nbchat_site_control (
 id integer primary key default 1 check (id=1),
 locked boolean not null default false,
 allowed_user_ids uuid[] not null default '{}'::uuid[],
 jax_user_id uuid,
 updated_at timestamptz not null default now()
);
insert into public.nbchat_site_control(id,locked,allowed_user_ids) values(1,false,'{}'::uuid[]) on conflict(id) do nothing;
alter table public.nbchat_site_control enable row level security;
grant select,insert,update on public.nbchat_site_control to authenticated;
drop policy if exists "Authenticated read site maintenance" on public.nbchat_site_control;
create policy "Authenticated read site maintenance" on public.nbchat_site_control for select to authenticated using(true);
drop policy if exists "Admins manage site maintenance" on public.nbchat_site_control;
create policy "Admins manage site maintenance" on public.nbchat_site_control for all to authenticated using(public.has_nbchat_permission('manage_announcements')) with check(public.has_nbchat_permission('manage_announcements'));
