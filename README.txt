MINAH INTERNATIONAL School Management Portal — PWA demo

Included:
- Account registration (Full Name, Email Address, Create Password, Confirm Password)
- Login/logout
- Dashboard
- Student, teacher, class/subject, attendance, fee, examination results and reports sections
- Add/delete records and export current section to CSV
- PWA manifest and service worker for install/offline app shell

IMPORTANT:
This is a front-end demo. It stores account credentials and records in browser localStorage.
Do not use real student information or real passwords in this demo. Production use requires
a backend, database, server-side password hashing, role-based access control, backups,
and appropriate privacy/security safeguards.

How to test/install:
1. Extract the ZIP.
2. Serve the folder through localhost (e.g. VS Code Live Server) or HTTPS. PWA installation
   and service workers generally do not work by opening index.html directly via file://.
3. Open index.html on the served site, create an account, then use the dashboard.
4. In a supported browser, use its Install app option to install the portal.
