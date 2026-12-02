-- NBChat friend request visibility fix
-- Existing contacts policy only allowed users to SELECT rows they owned.
-- Incoming requests are rows where contact_id = auth.uid(), so they were invisible.
drop policy if exists "view contacts involving me" on public.contacts;
create policy "view contacts involving me" on public.contacts
  for select to authenticated
  using (owner_id=auth.uid() or contact_id=auth.uid());
