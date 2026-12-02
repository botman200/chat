-- Nbchat attachment-system v2 migration
-- Run once in the Supabase SQL Editor. This does not delete or move existing files.
-- The bucket stays private. Existing attachment_path values remain valid.

insert into storage.buckets(id,name,public,file_size_limit)
values('chat-attachments','chat-attachments',false,20971520)
on conflict(id) do update set public=false,file_size_limit=20971520;

drop policy if exists "chat attachments readable by members" on storage.objects;
drop policy if exists "chat members upload attachments" on storage.objects;
drop policy if exists "chat members delete own attachments" on storage.objects;

-- Use text comparison for the chat folder so malformed/legacy paths cannot
-- trigger a UUID cast exception. Both supported membership records are checked.
create policy "chat attachments readable by members"
on storage.objects for select to authenticated
using (
  bucket_id='chat-attachments'
  and exists (
    select 1 from public.chats c
    where c.id::text=(storage.foldername(name))[2]
      and (
        c.member_ids @> array[auth.uid()]::uuid[]
        or exists (
          select 1 from public.chat_members cm
          where cm.chat_id=c.id and cm.user_id=auth.uid()
        )
      )
  )
);

create policy "chat members upload attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id='chat-attachments'
  and (storage.foldername(name))[1]=auth.uid()::text
  and exists (
    select 1 from public.chats c
    where c.id::text=(storage.foldername(name))[2]
      and (
        c.member_ids @> array[auth.uid()]::uuid[]
        or exists (
          select 1 from public.chat_members cm
          where cm.chat_id=c.id and cm.user_id=auth.uid()
        )
      )
  )
);

-- Allows Nbchat to remove an uploaded object if the matching message insert fails.
create policy "chat members delete own attachments"
on storage.objects for delete to authenticated
using (
  bucket_id='chat-attachments'
  and (storage.foldername(name))[1]=auth.uid()::text
  and exists (
    select 1 from public.chats c
    where c.id::text=(storage.foldername(name))[2]
      and (
        c.member_ids @> array[auth.uid()]::uuid[]
        or exists (
          select 1 from public.chat_members cm
          where cm.chat_id=c.id and cm.user_id=auth.uid()
        )
      )
  )
);
