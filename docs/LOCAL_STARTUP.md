# Local startup and database readiness

## Current normal database state (DB-VERIFY-02)

The locally configured normal target is `interview_app` on `localhost:5433`. An authorized read-only inspection found eight application tables and two user rows. It has no `SequelizeMeta` history, no three interview resume columns, and no `messages.client_message_id` or its unique retry index. Its baseline column definitions, enum values, and required relationships match the initial migration; several unique constraints are redundant copies. No schema or records were changed.

The database is reachable through its configured identity; normal backend startup was not tested during this read-only inspection. Resume and chat retry operations require the missing forward migrations. Do not run `migrate:apply` against this database: the guarded runner rejects an existing schema without baseline history. Complete a separately approved backup, restore check, baseline adoption, and forward migration plan first. See [DATABASE_MIGRATIONS.md](DATABASE_MIGRATIONS.md).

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

If the backend exits before listening, check database host/port and authentication settings locally. Errors such as `column does not exist` or `relation "SequelizeMeta" does not exist` point to schema/history readiness; do not use automatic synchronization, delete data, or insert migration history to bypass them. A `FETCH_ERROR` on the verification page indicates that the browser cannot reach the backend. The normal database was inspected read-only; no migration or adoption was authorized in DB-VERIFY-02.
