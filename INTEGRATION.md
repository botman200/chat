# Nbchat complete integration status

The main app shell loads `app.js` and combines chat, account, accessibility, announcements, admin, and public-board features into the same page.

## SQL scripts to run

Run these once in Supabase SQL Editor, after your existing Supabase schema:

1. `admin-features.sql`
2. `app-improvements.sql`
3. `public-board.sql`

The existing `supabase.sql` must already be active. Back up the database first and inspect the scripts before running them on production.

## Client features now integrated

- Direct and group chat
- Text message editing and deletion
- Search within the active chat
- Pinning and attachment support
- Profile and avatar updates
- Read-receipt and typing-presence foundations
- Announcements
- Permission-checked admin panel
- Public text-only board
- Light/dark/system theme
- Larger text, high contrast, and reduced motion
- Responsive mobile layout
- Public-board text-only posting

## External setup still required

- Browser push notifications require HTTPS, a service worker, VAPID keys, a subscription table, and a delivery endpoint.
- Deploy `supabase/functions/deactivate-account/index.ts` only if account deletion is intended. It requires the Supabase service-role secret and must never be placed in browser code.
- Password recovery and session-management features were intentionally excluded.
