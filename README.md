# Nbchat

A Chromebook-friendly chat website by Jaxon. It supports email/password or Google sign-in, a contact list, direct chats, and user-created group chats.

## Important: configure Firebase before use

The page is a static website, but accounts and cross-device messaging require Firebase. The Firebase config in `index.html` is intentionally a placeholder; chat will not work until you configure your own Firebase project.

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/).
2. Add a **Web app** to the project and copy its config values into the `firebaseConfig` object in `index.html` (`apiKey`, `authDomain`, `projectId`, `appId`). These web config values identify the project; they are not admin credentials.
3. In **Authentication → Sign-in method**, enable **Email/Password** and **Google**.
4. In **Authentication → Settings → Authorized domains**, add the hostname where you publish the site (GitHub Pages is usually `botman200.github.io`).
5. Create a **Firestore Database** and publish the rules from [`firestore.rules`](firestore.rules) in Firestore → Rules.
6. Publish this repository using **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**. Visit the Pages URL after deployment.

Firebase billing/quotas and network filtering may affect availability. Test only with accounts you control.

## How contacts and groups work

Each account has a Firebase user ID. Copy the ID shown in the sidebar and share it with a person you trust; they can add you using **＋ Contact**. Start a direct chat by selecting a contact. Use **＋ Group** to name a group and choose contacts. Messages are stored in Firestore and sync for signed-in group members.

The profile collection contains display names and is readable by signed-in users to support adding a contact by ID. It does not contain email addresses. Share your ID intentionally. Firestore rules restrict profile changes, contacts, chat access, and message creation to authenticated users and chat members. Review the rules before deploying.

## Credits

Created for Jaxon.
