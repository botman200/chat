# Nbchat

A Chromebook-friendly chat website by Jaxon with Supabase email sign-in, contacts, direct chats, and group chats.

## Configure Supabase

1. In Supabase, open **SQL Editor → New snippet**.
2. Copy the complete contents of [`supabase.sql`](supabase.sql) into the editor and click **Run**. The script can be run again to replace the Nbchat policies if needed.
3. Enable **Email** under **Authentication → Sign In / Providers**.
4. In **Authentication → URL Configuration**, add the deployed GitHub Pages URL to the redirect URLs.
5. Publish this repository from **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**.

The site uses the project's public URL and publishable key in `index.html`. Never put the secret/service-role key in browser code or GitHub. Keep Row-Level Security enabled.

## Using Nbchat

Create an account with email and password. Copy your UUID using the copy button in the sidebar and share it with a person you trust. Add their UUID as a contact, open the contact to start a direct conversation, or create a group and select contacts. Messages sync live for chat members.

## Credits

Created for Jaxon.
