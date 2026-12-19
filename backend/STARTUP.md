# Backend startup and database schema

Normal backend startup loads configuration, registers the existing models and routes through their imports, authenticates the PostgreSQL connection, and then starts the Express listener. It does not create, alter, drop, or synchronize tables.

The configured database must already have a compatible schema. A successful connection proves that PostgreSQL accepted the connection; it does not prove that every required table or constraint exists. Schema creation and evolution are separate, explicit operations. DB-01B will establish migration adoption and schema verification.

DB-01A did not connect to the real database or modify existing schema or records. Its startup tests replace database, route, logger, and network dependencies with isolated doubles. BASE-03 later completed a live startup check against a separately authorized, provisioned PostgreSQL database with explicit SMTP isolation.

TEST-01 moved the existing Express configuration into `app.js`. Importing it does not start a listener or verify SMTP. Normal `server.js` startup still authenticates PostgreSQL before listening and explicitly requests the existing SMTP readiness diagnostic after database authentication. SMTP verification remains asynchronous and does not gate listening; its diagnostic can therefore appear after the listener starts.

For the separately authorized BASE-03 disposable runtime only, set process-level `ISOLATED_RUNTIME_CONFIRM=I_AUTHORIZE_ISOLATED_RUNTIME` and `ISOLATED_RUNTIME_DB_NAME` equal to the approved `DB_NAME`. The database host must be `127.0.0.1`. In this explicit mode, `server.js` verifies actual connected database identity before listening, binds to loopback, and the email utility neither creates nor uses a transport. Normal startup retains the existing SMTP behavior. Use synthetic JWT secrets and the dedicated disposable database credentials outside the repository; do not modify the existing `.env`. See [RUNTIME_BASELINE.md](../docs/RUNTIME_BASELINE.md) for the approved target, port 5000/5173 setup, live findings, and shutdown requirements.
