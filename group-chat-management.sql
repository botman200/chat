-- Nbchat group membership and leadership controls.
-- Run after supabase.sql and app-improvements.sql.
-- The current group creator is the group leader. Only that leader may add/remove members or transfer leadership.

create or replace function public.nbchat_add_group_member(target_chat_id uuid, target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_uid uuid := (select auth.uid());
  c public.chats%rowtype;
begin
  if current_uid is null then
    raise exception 'Sign in is required' using errcode = '42501';
  end if;

  select * into c
  from public.chats
  where id = target_chat_id and kind = 'group'
  for update;

  if not found or c.created_by <> current_uid then
    raise exception 'Only the group leader can add members' using errcode = '42501';
  end if;
  if target_user_id = current_uid then
    raise exception 'You are already a group member' using errcode = '22023';
  end if;
  if cardinality(c.member_ids) >= 50 then
    raise exception 'Groups may have at most 50 members' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.contacts
    where owner_id = current_uid and contact_id = target_user_id
  ) then
    raise exception 'You can only add one of your contacts' using errcode = '42501';
  end if;
  if target_user_id = any(c.member_ids) then
    raise exception 'That user is already in this group' using errcode = '22023';
  end if;

  update public.chats
  set member_ids = array_append(member_ids, target_user_id)
  where id = target_chat_id;

  insert into public.chat_members(chat_id, user_id)
  values (target_chat_id, target_user_id);
end;
$$;

create or replace function public.nbchat_transfer_group_leadership(target_chat_id uuid, target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_uid uuid := (select auth.uid());
  c public.chats%rowtype;
begin
  if current_uid is null then
    raise exception 'Sign in is required' using errcode = '42501';
  end if;

  select * into c
  from public.chats
  where id = target_chat_id and kind = 'group'
  for update;

  if not found or c.created_by <> current_uid then
    raise exception 'Only the current group leader can transfer leadership' using errcode = '42501';
  end if;
  if target_user_id = current_uid then
    raise exception 'You are already the group leader' using errcode = '22023';
  end if;
  if not (target_user_id = any(c.member_ids))
     or not exists (
       select 1 from public.chat_members
       where chat_id = target_chat_id and user_id = target_user_id
     ) then
    raise exception 'Leadership can only be transferred to a current group member' using errcode = '22023';
  end if;

  update public.chats
  set created_by = target_user_id
  where id = target_chat_id;
end;
$$;

revoke all on function public.nbchat_add_group_member(uuid, uuid) from public, anon;
revoke all on function public.nbchat_transfer_group_leadership(uuid, uuid) from public, anon;
grant execute on function public.nbchat_add_group_member(uuid, uuid) to authenticated;
grant execute on function public.nbchat_transfer_group_leadership(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
