# Nbchat

A lightweight live chat website with Supabase email sign-in, direct and group chats, file sharing, profile settings, nicknames, pinned messages, and emoji.

## Configure Supabase

1. In Supabase, open **SQL Editor → New snippet**.
2. Copy the complete contents of [`supabase.sql`](supabase.sql) into the editor and click **Run**. This creates or updates the tables, security policies, private chat attachment storage, and public avatar storage. It is safe to rerun.
3. Enable **Email** under **Authentication → Sign In / Providers**.
4. In **Authentication → URL Configuration**, add the deployed GitHub Pages URL to the redirect URLs.
5. Publish this repository from **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**.

The site uses the project's public URL and publishable key in `index.html`. Never put the secret/service-role key in browser code or GitHub. Keep Row-Level Security enabled.

## Optional admin database setup

For the admin database policies, run these scripts in this order from Supabase **SQL Editor**:

1. [`supabase.sql`](supabase.sql)
2. [`admin-access.sql`](admin-access.sql)
3. [`admin-features.sql`](admin-features.sql)

`admin-features.sql` creates the secure database tables and policies for delegated permissions, bans, and published announcements. The owner UUID is fixed in the SQL migration. Bans prevent access to Nbchat data and files through Row-Level Security, but do **not** disable Supabase Auth sign-in; fully blocking sign-in requires a trusted server/Edge Function using the Auth Admin API.

After running all three scripts, open `announcements.html` on your deployed site. Signed-in users can read published announcements. Accounts with `manage_announcements` permission see the publish, draft, unpublish, and delete controls; the owner account is authorized by the SQL migration. The permission check and data access are enforced by Supabase RPC/RLS, not just hidden UI.

## Using Nbchat

Create an account with email and password. Copy your UUID using **ID** in the sidebar and share it with a person you trust. Add their UUID as a contact and click their name to open a direct chat. Use **Nick** to set a local nickname. **Edit** opens profile settings for your username and picture. In a chat, attach an image or file (up to 20 MB), use the emoji picker, and pin or unpin messages. Pins are per-user. Profile pictures are public; chat attachments are private to chat members and use temporary signed download URLs.
