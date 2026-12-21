# Local startup and database readiness

## Current normal database state (COL-01)

Under explicit COL-01 approval, `0004-college-directory.js` was applied to `localhost:5433/interview_app`. The guarded import loaded 54,766 AISHE-derived college and university codes and attached `C-32870` to the existing Maharaja Agrasen Institute of Technology UUID. A fresh backup and a zero-change repeat import dry-run were verified. Signup now requires a directory result. See [COLLEGE.md](COLLEGE.md) for source age, backup hash, search API, and import safety.

## Earlier DB-02B baseline

The locally configured normal target is `interview_app` on `localhost:5433`. DB-02B created a retained custom-format backup, verified a transactional restore into fresh `interviewlog_db02b_restore`, then adopted baseline `0001` and applied forward migrations `0002` and `0003` under separate source-write approval. `SequelizeMeta` contains each version once. All three nullable interview resume columns, nullable `messages.client_message_id`, and the message retry unique index are present. Counts and content digests of existing records in all eight application tables stayed unchanged. The five pre-existing sets of redundant unique constraints were left intact. See [DATABASE_MIGRATIONS.md](DATABASE_MIGRATIONS.md) for backup and recovery details.

Normal backend startup returned HTTP 401 from `/api/auth/me`, indicating that the API is reachable and no session was supplied. The Vite login page returned HTTP 200. Startup did not synchronize the schema. During DB-02B, the backend was launched inside an execution sandbox that denied outbound TCP port 587, so its startup SMTP check failed. SMTP-01 confirmed DNS resolution, sandbox TCP `AccessDenied`, unrestricted TCP connectivity, and successful Gmail transporter authentication using the existing configuration. The backend was then restarted outside that sandbox; its log reported `Email transporter is ready`. One separately authorized SMTP-01 test email was accepted by the provider (`accepted=1`, `rejected=0`), and the user confirmed inbox receipt. The user also confirmed that login, protected profile access, refresh, and logout passed in the browser. Signup and verification-link use were not run in SMTP-01. No production email code or credentials changed. Do not use the disposable `migrate:apply` command against this normal database; the scoped `migrate:normal` command is documented in [DATABASE_MIGRATIONS.md](DATABASE_MIGRATIONS.md).

## Environment

`backend/.env` is local and ignored by Git. Required names are `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_HOST`, `DB_PORT`, `JWT_SECRET`, `REFRESH_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `FRONTEND_URL`. The frontend uses `VITE_API_URL` in `frontend/.env`. Keep passwords and tokens out of Git and terminal output.

Normal development uses the configured SMTP transport. Do not set `ISOLATED_RUNTIME_CONFIRM` or `ISOLATED_RUNTIME_DB_NAME` in a normal development terminal; the explicit isolated mode disables email delivery. The frontend origin configured by `FRONTEND_URL` must match the running Vite origin. The backend uses that origin for verification links and CORS/Socket.IO.

## PowerShell commands

Open a new terminal for each process. The backend reads `.env` from its current directory and does not run `sequelize.sync()` or migrations on startup.

```powershell
cd 'D:\InterviewLog(Latest)\backend'
npm.cmd start
```

```powershell
cd 'D:\InterviewLog(Latest)\frontend'
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

In another terminal, check the API without logging in:

```powershell
try { Invoke-WebRequest -UseBasicParsing 'http://localhost:5000/api/auth/me' }
catch { $_.Exception.Response.StatusCode.value__ }
```

An HTTP `401` from `/api/auth/me` means the backend is reachable and a session is needed. Open `http://localhost:5173/signup` or `http://localhost:5173/login`. After login, `http://localhost:5173/profile` is protected; reload it to check session restoration, then log out. A verification email link needs both servers running and must be opened before its expiry.

If the backend exits before listening, check database host/port and authentication settings locally. Errors such as `column does not exist` or `relation "SequelizeMeta" does not exist` point to schema/history readiness; do not use automatic synchronization, delete data, or insert migration history to bypass them. A `FETCH_ERROR` on the verification page indicates that the browser cannot reach the backend.

Manual use checklist: open `/signup` or `/login`, sign in with your own account or register, confirm email verification if registering, open `/profile`, refresh to check session restoration, then log out. After that, visit interview, friendship, and Inbox pages. An existing verified account can use `/login` directly. Keep your password and verification link private. The SMTP-01 login/profile/refresh/logout result was reported by the user; the agent did not handle account credentials or perform browser account mutations.
