-- Optional Nbchat administrator access. Run after supabase.sql in Supabase SQL Editor.
-- This grants the authenticated user below full access to Nbchat data and files
-- through Row Level Security. It does not expose a service-role key.

create or replace function public.is_nbchat_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select (select auth.uid()) = '3c2887d1-d53c-40c7-95a5-0489f2998984'::uuid;
$$;

revoke all on function public.is_nbchat_admin() from public, anon;
grant execute on function public.is_nbchat_admin() to authenticated;

drop policy if exists "Nbchat admin full access" on public.profiles;
create policy "Nbchat admin full access" on public.profiles
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on public.contacts;
create policy "Nbchat admin full access" on public.contacts
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on public.chats;
create policy "Nbchat admin full access" on public.chats
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on public.chat_members;
create policy "Nbchat admin full access" on public.chat_members
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on public.messages;
create policy "Nbchat admin full access" on public.messages
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on public.message_pins;
create policy "Nbchat admin full access" on public.message_pins
  for all to authenticated
  using (public.is_nbchat_admin())
  with check (public.is_nbchat_admin());

drop policy if exists "Nbchat admin full access" on storage.objects;
create policy "Nbchat admin full access" on storage.objects
  for all to authenticated
  using (
    public.is_nbchat_admin()
    and bucket_id in ('chat-attachments', 'nbchat-avatars')
  )
  with check (
    public.is_nbchat_admin()
    and bucket_id in ('chat-attachments', 'nbchat-avatars')
  );
