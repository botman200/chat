-- NBChat base64 file transfer v1
-- Run this migration in the Supabase SQL Editor before deploying v0.4.31.
-- Ordinary messages remain limited to 2,000 characters. File bytes live in
-- separate chunks; message rows contain only a short marker and file metadata.

alter table public.messages add column if not exists file_size bigint;
alter table public.messages drop constraint if exists messages_file_size_limit;
alter table public.messages add constraint messages_file_size_limit
  check (file_size is null or file_size between 1 and 15728640);
alter table public.messages drop constraint if exists messages_text_check;
alter table public.messages add constraint messages_text_check
  check (char_length(text) between 1 and 2000);

create table if not exists public.message_file_chunks (
  message_id bigint not null references public.messages(id) on delete cascade,
  chat_id uuid not null references public.chats(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  chunk_index integer not null check (chunk_index between 0 and 81),
  chunk_data text not null check (char_length(chunk_data) <= 300000),
  created_at timestamptz not null default now(),
  primary key (message_id, chunk_index)
);

create index if not exists message_file_chunks_chat_message_idx
  on public.message_file_chunks(chat_id, message_id);

alter table public.message_file_chunks enable row level security;
grant select, insert on public.message_file_chunks to authenticated;

drop policy if exists "chat members read file chunks" on public.message_file_chunks;
drop policy if exists "senders insert file chunks" on public.message_file_chunks;

create policy "chat members read file chunks"
on public.message_file_chunks for select to authenticated
using (
  exists (
    select 1
    from public.chats c
    where c.id = message_file_chunks.chat_id
      and c.member_ids @> array[auth.uid()]::uuid[]
  )
);

create policy "senders insert file chunks"
on public.message_file_chunks for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1
    from public.messages m
    join public.chats c on c.id = m.chat_id
    where m.id = message_file_chunks.message_id
      and m.chat_id = message_file_chunks.chat_id
      and m.sender_id = auth.uid()
      and c.member_ids @> array[auth.uid()]::uuid[]
  )
);

-- Include the chunk table in Realtime for future transfer progress support.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime'
      and schemaname='public'
      and tablename='message_file_chunks'
  ) then
    alter publication supabase_realtime add table public.message_file_chunks;
  end if;
end $$;
