# MINAH INTERNATIONAL — Firebase School Portal

Responsive school portal starter with Firebase Authentication and Cloud Firestore. Initial login form is deliberately simple: email and password. Account creation is a separate toggle and is restricted to parent self-registration. Roles are not selected at login and cannot be self-elevated.

## Before publishing (required)
1. Firebase Console → Authentication → Sign-in method: enable Email/Password.
2. Create a Firestore database.
3. Set `ADMIN_EMAIL` in `app.js` to the exact administrator email address. Replace `admin@minahinternational.com` in `firestore.rules` with the same address.
4. Sign up using that email, verify the email address, then sign in. The exact verified configured email receives administrator access.
5. Publish `firestore.rules` in Firestore → Rules.
6. Add your Hosting domain under Authentication → Settings → Authorized domains.
7. Deploy with Firebase Hosting (commands below).

## Roles and access
- **Administrator:** full navigation and management access, including Parents and Reports.
- **Parent:** can read records linked by their exact login email in `parentEmail`; parent records use `email`.
- **Teacher:** role must be assigned by the administrator in the user's Firestore `users/{uid}` profile. Teacher record visibility is scoped by `teacherEmail` (and their own `email` in the teachers collection).
- New self-registrations receive the `parent` role only. Never allow public role selection or open Firestore rules.

To assign a teacher, have them register as a parent first, then as administrator update their `users/{uid}` document's `role` to `teacher`. To assign additional administrators, use Firebase Admin SDK custom claims and adapt the rules/client accordingly; do not expose admin role assignment in public signup.

## Parent association
Use the exact parent login email in a child's `parentEmail` and associated attendance, fee, and result records. Teacher-scoped records should use exact `teacherEmail`.

## Hosting
Install Node.js and Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```
Select existing project `minah-international`, public directory `.`, do not configure as SPA, and preserve the included files. Then:
```bash
firebase deploy --only hosting,firestore:rules
```

## Production-readiness note
This is a functional starter, not a fully audited SIS. Test every role using separate accounts and Firestore rules emulator before entering real student or financial information. Add server-side validated role provisioning, audit logs, backups, retention controls, and formal privacy/security review. Firebase web config is client config; never publish service-account private keys.


## Admin sign-in setup
Configured administrator email: `admin@minahinternational.com`
Temporary starter password requested: `Admin@2026`

Create this account in Firebase Authentication (Email/Password), set its email as verified in the Firebase Console, and use the password above for the initial sign-in. Change the password immediately after first login. The ZIP cannot create a Firebase Auth account inside your project; this setup step is required.

Navigation now includes Dashboard, Students, Teachers, Classes, Subjects, Attendance, Examination Results, Reports, and Settings. Parent and Fees pages are not shown in the portal menu.
