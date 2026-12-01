# Nbchat application improvements

## Database migration

Run `app-improvements.sql` in the Supabase SQL Editor after the existing schema/admin scripts. This adds message read receipts, typing presence, notification preference storage, admin audit logs, safe group-management RPCs, and own-message edit/delete policies. It is idempotent. Inspect the SQL and back up the project before applying it to production.

## Account deletion Edge Function

The account deletion function lives at `supabase/functions/deactivate-account/index.ts`. Deploy it with the Supabase CLI and configure the project service-role key as an Edge Function secret. The service-role key must never be embedded in `index.html` or shipped to browsers. The function verifies the caller's access token and requires the exact phrase `DELETE MY ACCOUNT`; deleting a Supabase Auth account cascades its Nbchat records.

## Remaining client integration / external setup

The migration creates secure foundations, but does not by itself add the corresponding controls to the main app. The client still needs UI wiring for read receipts, typing indicators, message search/edit/delete, group management, notification settings, audit-log viewing, and account deletion. Browser push also requires a service worker, VAPID keys, a delivery endpoint, and an opt-in flow. Configure email confirmation in Supabase Auth; email verification is not something a static client can enforce by itself. Avatar replacement should remove the prior object only after a new upload and profile update succeed. Existing avatar and attachment bucket size limits remain enforced in Supabase Storage.
