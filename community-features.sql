-- NBChat community features v0.4.81
-- Run once in the Supabase SQL Editor.
alter table public.chats
  add column if not exists theme_color text not null default '#2b5b8c';
alter table public.chats
  drop constraint if exists chats_theme_color_hex_check;
alter table public.chats
  add constraint chats_theme_color_hex_check
  check (theme_color ~ '^#[0-9A-Fa-f]{6}$');

create table if not exists public.nbchat_drawing_boards (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null unique references public.chats(id) on delete cascade,
  strokes jsonb not null default '[]'::jsonb,
  is_open boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists nbchat_drawing_boards_open_idx
  on public.nbchat_drawing_boards(is_open, updated_at desc);

alter table public.nbchat_drawing_boards enable row level security;
grant select, insert, update, delete on public.nbchat_drawing_boards to authenticated;

drop policy if exists "group members read drawing boards" on public.nbchat_drawing_boards;
create policy "group members read drawing boards"
on public.nbchat_drawing_boards for select to authenticated
using (
  exists (
    select 1 from public.chat_members cm
    where cm.chat_id = nbchat_drawing_boards.chat_id
      and cm.user_id = auth.uid()
  )
  or public.has_nbchat_permission('manage_announcements')
);

drop policy if exists "group members create drawing boards" on public.nbchat_drawing_boards;
create policy "group members create drawing boards"
on public.nbchat_drawing_boards for insert to authenticated
with check (
  exists (
    select 1 from public.chat_members cm
    where cm.chat_id = nbchat_drawing_boards.chat_id
      and cm.user_id = auth.uid()
  )
);

drop policy if exists "group members update drawing boards" on public.nbchat_drawing_boards;
create policy "group members update drawing boards"
on public.nbchat_drawing_boards for update to authenticated
using (
  exists (
    select 1 from public.chat_members cm
    where cm.chat_id = nbchat_drawing_boards.chat_id
      and cm.user_id = auth.uid()
  )
  or public.has_nbchat_permission('manage_announcements')
)
with check (
  exists (
    select 1 from public.chat_members cm
    where cm.chat_id = nbchat_drawing_boards.chat_id
      and cm.user_id = auth.uid()
  )
  or public.has_nbchat_permission('manage_announcements')
);

drop policy if exists "group members delete drawing boards" on public.nbchat_drawing_boards;
create policy "group members delete drawing boards"
on public.nbchat_drawing_boards for delete to authenticated
using (
  exists (
    select 1 from public.chat_members cm
    where cm.chat_id = nbchat_drawing_boards.chat_id
      and cm.user_id = auth.uid()
  )
  or public.has_nbchat_permission('manage_announcements')
);

-- Enable Supabase Realtime updates for the admin's live open-board monitor.
do $$
begin
  alter publication supabase_realtime add table public.nbchat_drawing_boards;
exception when duplicate_object then null;
end $$;

-- Members may change only the theme field; this avoids broadening UPDATE
-- permissions on the chats table.
create or replace function public.set_nbchat_group_theme(
  target_chat_id uuid,
  new_theme_color text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if new_theme_color !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'Invalid theme color';
  end if;
  if not exists (
    select 1 from public.chats c
    join public.chat_members cm on cm.chat_id = c.id
    where c.id = target_chat_id
      and c.kind = 'group'
      and cm.user_id = auth.uid()
  ) then
    raise exception 'You must be a member of this group';
  end if;
  update public.chats set theme_color = new_theme_color where id = target_chat_id;
  return true;
end;
$$;
revoke all on function public.set_nbchat_group_theme(uuid,text) from public;
grant execute on function public.set_nbchat_group_theme(uuid,text) to authenticated;


-- User-submitted feature recommendations and the administrator inbox.
create table if not exists public.nbchat_feature_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'NBChat user',
  title text not null check (char_length(title) between 1 and 100),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'new'
    check (status in ('new','reviewing','planned','completed','declined')),
  admin_note text not null default '' check (char_length(admin_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists nbchat_feature_recommendations_created_idx
  on public.nbchat_feature_recommendations(created_at desc);

alter table public.nbchat_feature_recommendations enable row level security;
grant select, insert, update, delete on public.nbchat_feature_recommendations to authenticated;

-- Explicit table privileges plus a tightly scoped SECURITY DEFINER delete
-- function avoid client-side DELETE privilege/RLS edge cases.
grant select, insert, update, delete on table public.nbchat_feature_recommendations to authenticated;

create or replace function public.nbchat_delete_own_declined_recommendation(
  recommendation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  delete from public.nbchat_feature_recommendations
  where id = recommendation_id
    and user_id = auth.uid()
    and status = 'declined';

  get diagnostics deleted_count = row_count;
  return deleted_count = 1;
end;
$$;
revoke all on function public.nbchat_delete_own_declined_recommendation(uuid) from public;
grant execute on function public.nbchat_delete_own_declined_recommendation(uuid) to authenticated;


-- A declined recommendation must include a reason visible to its submitter.
alter table public.nbchat_feature_recommendations
  drop constraint if exists nbchat_feature_recommendations_decline_reason_check;
alter table public.nbchat_feature_recommendations
  add constraint nbchat_feature_recommendations_decline_reason_check
  check (status <> 'declined' or length(btrim(admin_note)) > 0) not valid;

drop policy if exists "users delete own declined recommendations" on public.nbchat_feature_recommendations;
create policy "users delete own declined recommendations"
on public.nbchat_feature_recommendations for delete to authenticated
using (user_id = auth.uid() and status = 'declined');

drop policy if exists "users submit feature recommendations" on public.nbchat_feature_recommendations;
create policy "users submit feature recommendations"
on public.nbchat_feature_recommendations for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'new'
  and admin_note = ''
);

drop policy if exists "users read their own feature recommendations" on public.nbchat_feature_recommendations;
create policy "users read their own feature recommendations"
on public.nbchat_feature_recommendations for select to authenticated
using (user_id = auth.uid());

drop policy if exists "admins read feature recommendations" on public.nbchat_feature_recommendations;
create policy "admins read feature recommendations"
on public.nbchat_feature_recommendations for select to authenticated
using (public.has_nbchat_permission('manage_announcements'));

drop policy if exists "admins update feature recommendations" on public.nbchat_feature_recommendations;
create policy "admins update feature recommendations"
on public.nbchat_feature_recommendations for update to authenticated
using (public.has_nbchat_permission('manage_announcements'))
with check (public.has_nbchat_permission('manage_announcements'));

do $$
begin
  alter publication supabase_realtime add table public.nbchat_feature_recommendations;
exception when duplicate_object then null;
end $$;
