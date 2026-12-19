# Backend startup and database schema

Normal backend startup loads configuration, registers the existing models and routes through their imports, authenticates the PostgreSQL connection, and then starts the Express listener. It does not create, alter, drop, or synchronize tables.

The configured database must already have a compatible schema. A successful connection proves that PostgreSQL accepted the connection; it does not prove that every required table or constraint exists. Schema creation and evolution are separate, explicit operations. DB-01B will establish migration adoption and schema verification.

DB-01A did not connect to the real database or modify existing schema or records. Its startup tests replace database, route, logger, and network dependencies with isolated doubles. A future live startup check requires an authorized isolated database with a provisioned schema and isolated SMTP.

TEST-01 moved the existing Express configuration into `app.js`. Importing it does not start a listener or verify SMTP. Normal `server.js` startup still authenticates PostgreSQL before listening and explicitly requests the existing SMTP readiness diagnostic after database authentication. SMTP verification remains asynchronous and does not gate listening; its diagnostic can therefore appear after the listener starts.
