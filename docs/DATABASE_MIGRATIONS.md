# Database migration baseline (DB-01B.1)

## Current COL-01 directory migration

After the historical DB-01B baseline and DB-02B adoption below, migration `0004-college-directory.js` was applied to the normal `interview_app` database under separate COL-01 approval. It adds nullable directory metadata and pending-registration college ID, removes college-name uniqueness, and adds AISHE/search indexes. The guarded normal runner now recognizes four ordered versions and requires a new directory-specific confirmation for `apply`. Its preceding three-version statements below describe the earlier checkpoints. See [COLLEGE.md](COLLEGE.md) for the pinned source, exact backup, import and verification results.

This is an **offline implementation** of the schema declared by the current Sequelize models. It is not a verified description of the existing live PostgreSQL database. No database was connected or migrated for DB-01B.1.

## Declared schema inventory

The eight models use the named, lowercase tables below. Each has a UUID `id` primary key and `created_at` / `updated_at` timestamps (`TIMESTAMP WITH TIME ZONE`, non-null). The `id` default is Sequelize's application-side UUIDV4 generator; the migration deliberately has no PostgreSQL UUID-generation default. Except on `interviews`, timestamp values are supplied by Sequelize, with no declared database default. PostgreSQL timestamp precision and generated constraint names require live verification.

| Model / table | Other declared columns | Foreign keys and delete action | Unique and other indexes |
|---|---|---|---|
| College / `colleges` | `name` TEXT NOT NULL | None | `name` unique |
| User / `users` | `full_name`, `email`, `password`, `branch`, `stream` TEXT NOT NULL; `start_date`, `end_date` VARCHAR(255) NOT NULL; `role` ENUM NOT NULL default `USER`; `refresh_token` TEXT nullable; `is_active` BOOLEAN NOT NULL default true; `avatar_type` ENUM NOT NULL default `PRESET`; `avatar_key` VARCHAR(255) NOT NULL default `default` | `college_id` UUID NOT NULL → `colleges.id`, ON DELETE CASCADE, ON UPDATE CASCADE | `email` unique |
| Interview / `interviews` | `title`, `company_name`, `role`, `description` TEXT NOT NULL; `difficulty` ENUM nullable default `medium`; `job_type` ENUM NOT NULL; `interview_date` DATE NOT NULL; `status` ENUM NOT NULL default `PENDING`; `rejection_reason` ENUM nullable | `user_id` → `users.id`; `college_id` → `colleges.id`; both UUID NOT NULL, ON DELETE CASCADE, ON UPDATE CASCADE | None beyond primary key |
| Friendship / `friendships` | `status` ENUM NOT NULL; `blocked_by` UUID nullable | `user_one`, `user_two` → `users.id`, ON DELETE CASCADE; `sender_id`, `receiver_id` → `users.id`, ON DELETE NO ACTION. All four are UUID NOT NULL with ON UPDATE CASCADE. The sender and receiver references arise from associations. | Composite unique `friendships_user_one_user_two` (`user_one`, `user_two`) |
| Conversation / `conversations` | `last_message_text` TEXT nullable; `last_message_at` TIMESTAMP WITH TIME ZONE nullable; `user_one_unread`, `user_two_unread` INTEGER nullable default 0; `is_deleted` BOOLEAN nullable default false | `user_one_id`, `user_two_id` UUID NOT NULL → `users.id`, ON DELETE NO ACTION, ON UPDATE CASCADE; references arise from associations | Composite unique `conversations_user_one_id_user_two_id`; index `conversations_last_message_at` |
| Message / `messages` | `content` TEXT NOT NULL; `status` ENUM nullable default `SENT`; `is_deleted` BOOLEAN nullable default false | `conversation_id` UUID NOT NULL → `conversations.id`, ON DELETE CASCADE; `sender_id` UUID NOT NULL → `users.id`, ON DELETE NO ACTION. Both ON UPDATE CASCADE; references arise from associations. | Indexes `messages_conversation_id`, `messages_sender_id`, `messages_created_at` |
| EmailVerification / `email_verifications` | `full_name`, `email`, `password`, `branch`, `stream`, `college_name`, `avatar_key`, `token` TEXT NOT NULL; `start_date`, `end_date` VARCHAR(255) NOT NULL; `expires_at` TIMESTAMP WITH TIME ZONE NOT NULL | None | `email` and `token` individually unique |
| PasswordReset / `password_resets` | `email`, `token` TEXT NOT NULL; `expires_at` TIMESTAMP WITH TIME ZONE NOT NULL | None | `token` unique |

Exact enum values and capitalization:

| Table.column | Values |
|---|---|
| `users.role` | `USER`, `ADMIN` |
| `users.avatar_type` | `PRESET` |
| `interviews.difficulty` | `easy`, `medium`, `hard` |
| `interviews.job_type` | `oncampus(internship)`, `oncampus(internship + fulltime)`, `offcampus(internship)`, `offcampus(internship + fulltime)` |
| `interviews.status` | `PENDING`, `APPROVED`, `REJECTED` |
| `interviews.rejection_reason` | `Spam`, `Fake`, `Abusive` |
| `friendships.status` | `PENDING`, `ACCEPTED`, `BLOCKED` |
| `messages.status` | `SENT`, `DELIVERED`, `SEEN` |

`interviews.created_at` and `interviews.updated_at` explicitly use `DATE(6)` and database default `CURRENT_TIMESTAMP(6)`. All other timestamp fields use the model's ordinary `DATE` mapping. No additional server-side defaults, extensions, foreign keys or indexes are introduced. `sender_id`, `receiver_id`, and `blocked_by` on friendships are distinct: the first two acquire references from associations; `blocked_by` has no declared reference.

## Migration mechanism and safety

Umzug 3.8.3 reads lexically ordered files in `backend/migrations`. `0001-initial-schema.js` creates tables in dependency order: colleges, users, interviews, friendships, conversations, messages, email verifications, password resets. SequelizeStorage records applied names in `SequelizeMeta`; Umzug skips recorded versions. An offline test checks this sequence with in-memory history storage. The initial schema operations run inside one PostgreSQL transaction. The history record is written by Umzug after the migration transaction, so an interruption between schema commit and history recording needs investigation; a rerun refuses the resulting unrecorded application tables. PostgreSQL enum creation, transaction behavior, index names, generated SQL, and history behavior still require disposable database verification.

`npm.cmd run migrate:inspect` lists migration files **offline** and needs no database settings. `npm.cmd run migrate:apply` is a **database-changing command** and was not run for DB-01B.1. It requires all of these explicitly supplied environment variables, with values kept out of the repository:

| Variable | Purpose |
|---|---|
| `MIGRATION_DB_HOST`, `MIGRATION_DB_PORT` | Isolated PostgreSQL endpoint |
| `MIGRATION_DB_NAME`, `MIGRATION_DB_USER`, `MIGRATION_DB_PASS` | Isolated database and role |
| `MIGRATION_EXPECTED_DB_NAME` | Must exactly match `MIGRATION_DB_NAME` |
| `MIGRATION_DISPOSABLE_CONFIRM` | Must equal `I_AUTHORIZE_DISPOSABLE_DATABASE` |

The runner does not load the application's `.env` or require JWT/SMTP settings. If `DB_NAME` is already present in the process environment, the migration target must differ from it. A read-only table check occurs before Umzug can create `SequelizeMeta`; application tables without a recorded initial version cause refusal. The initial migration also checks for conflicting application tables within its transaction. The runner does not automatically adopt a pre-existing schema. Database names or confirmation strings alone do not establish disposability; verify the target's identity and ownership before supplying them.

There is no unrestricted rollback command. The initial migration's `down` rejects execution because dropping its tables would delete records. A rollback cannot restore deleted data. Future forward migrations should include their own data-safety plan.

## DB-01B.2 workflow A: fresh disposable database

Provision a separately identified database, for example `interviewlog_migration_sandbox`, with a dedicated role such as `interviewlog_migrator_sandbox`. Use isolated credentials. Confirm host, port, database name, role, and absence of application tables before running `migrate:apply`. Compare resulting PostgreSQL tables, columns, types, enum types, defaults, constraints, indexes, foreign-key actions and history with the model inventory above. Exercise a second run to verify idempotent history handling, then run isolated integration tests. Do not point the application at the current user database for this verification.

On this Windows host, PostgreSQL 18 and 19 directories each contain `psql.exe` and `pg_ctl.exe`; a pgAdmin 4 installation is present. These commands, Docker and Podman were not found on `PATH`. Inspect the local server configuration before choosing an isolated local database. A container is an alternative only if container tooling is installed later. No service or database was started for DB-01B.1.

## DB-01B.2 workflow B: existing InterviewLog database

Obtain explicit authorization before connecting. Establish a tested backup and restoration plan. Inspect the live schema using read-only operations, then compare all tables, columns, types, nullability, defaults, constraints, indexes, enums and foreign-key actions with this declared baseline. Record differences and prepare a data-preserving reconciliation or adoption plan. Obtain approval before changing schema or migration history. Matching table names alone do not prove compatibility. Do not manually mark `0001-initial-schema.js` applied before the schema has been fully verified.

## DB-01B.2 authorized disposable verification

The original approved target on port 5432 could not authenticate with the dedicated role; no query ran there. The owner then explicitly approved a **separate PostgreSQL 19 cluster** on `127.0.0.1:55432`, with database `interviewlog_migration_test` and role `interviewlog_test_user`. Its data and nonsecret target manifest are under the ignored `.local-postgres-db01b2/` directory. Random credentials were generated in a separate temporary directory outside the repository; the manifest records their location without their values. The cluster remains running and is intentionally retained for review. Existing PostgreSQL services on ports 5432 and 5433 were not changed.

The isolated cluster was initialized with PostgreSQL 19.0, bound only to `127.0.0.1:55432`. The dedicated login role has no superuser, createdb, createrole or replication privileges and owns the new database. Before migration, a read-only catalog check showed `public` had no tables, constraints, indexes, enum types or history. The connected database, user, session user, address, port, schema and CREATE privilege matched the approved target.

The first identity check against the isolated administrator connection exposed a PostgreSQL representation detail: `inet_server_addr()::text` includes `/32` for IPv4. The runner now uses `host(inet_server_addr())` to compare the bare address. The failed check preceded role/database creation; after this targeted correction, provisioning and migration succeeded.

The generated local credentials are outside tracked source. Commands use the manifest's `passFile` path through `PGPASSFILE`, plus `MIGRATION_USE_PGPASS=I_USE_LOCAL_PGPASS`; `MIGRATION_DB_PASS` and `PGPASSWORD` remain unset. The runner never reads the application's `.env` and refuses a pgpass file inside the repository. Do not copy generated credentials into source or chat.

The explicit, nonsecret target settings are `MIGRATION_DB_HOST=127.0.0.1`, `MIGRATION_DB_PORT=55432`, `MIGRATION_DB_NAME=interviewlog_migration_test`, `MIGRATION_DB_USER=interviewlog_test_user`, `MIGRATION_EXPECTED_DB_NAME=interviewlog_migration_test`, and `MIGRATION_DISPOSABLE_CONFIRM=I_AUTHORIZE_DISPOSABLE_DATABASE`. The integration suite additionally requires `MIGRATION_INTEGRATION_CONFIRM=I_AUTHORIZE_SYNTHETIC_WRITES`. These values do not authorize any other database.

The following sequence ran from `backend` with those settings supplied in the process environment:

1. `npm.cmd run migrate:catalog` confirmed the approved identity and empty schema.
2. `npm.cmd run migrate:apply` applied `0001-initial-schema.js` exactly once.
3. `npm.cmd run migrate:catalog` captured eight application tables, `SequelizeMeta`, 81 application columns, declared enum values, foreign keys, unique constraints and indexes.
4. `npm.cmd run test:postgres` passed 12 real model/catalog tests. Synthetic records were in rollback transactions. The default `npm.cmd test` remains offline.
5. A snapshot before a second `npm.cmd run migrate:apply` matched the post-run snapshot byte-for-byte as parsed catalog data. The second run applied no migrations; history remained one row and all eight application tables contained zero rows.

| Model/table | Verified physical PostgreSQL properties | Result |
|---|---|---|
| College / `colleges` | 4 columns; UUID primary key; required name and unique constraint | MATCH |
| User / `users` | 16 columns; unique email; college FK with CASCADE delete; role and avatar enums/defaults | MATCH |
| Interview / `interviews` | 14 columns; user/college FKs; moderation enums; `CURRENT_TIMESTAMP(6)` defaults | MATCH |
| Friendship / `friendships` | 9 columns; four user FKs with declared delete actions; unique canonical pair index | MATCH |
| Conversation / `conversations` | 10 columns; two user FKs; unique pair and last-message index; unread defaults | MATCH |
| Message / `messages` | 8 columns; conversation/user FKs; status enum; three declared indexes | MATCH |
| EmailVerification / `email_verifications` | 14 columns; unique email/token; required expiry and token | MATCH |
| PasswordReset / `password_resets` | 6 columns; unique token; required expiry | MATCH |

Catalog comparison tested physical types, nullability, SQL defaults, timestamp precision (6), enum values and capitalization, foreign-key definitions and actions, unique constraints and explicit indexes against initialized model metadata. Application-side UUID generation was exercised; no server-side UUID default appeared. Constraint-name differences were not treated as semantic differences. No schema mismatch was found on this fresh target.

The runner checks `current_database()`, `current_user`, `session_user`, `current_schema()`, server port and address, schema CREATE privilege, and non-superuser status before writes. It rejects a partially created baseline, unexpected tables, or a full baseline without exactly one recorded initial version. It does not currently serialize concurrent runners: run only one migration process at a time. An authentication or SQL failure must be investigated from the target identity and read-only catalog state; do not auto-drop tables, delete history, rerun a destructive rollback, or mark a migration applied to bypass the guard. The schema transaction and Umzug history write form an interruption boundary; a committed schema without history requires a reviewed recovery plan.

The owner separately approved `interviewlog_migration_guard_test` on this same isolated cluster. A read-only check confirmed it was absent before creation and empty immediately afterward. The dedicated test role then created only a synthetic `users` table and `SequelizeMeta` containing one forged `0001-initial-schema.js` row. The guarded `migrate:apply` command exited 1 with the expected partial-baseline refusal, before Umzug ran. A post-rejection catalog check still showed only those two tables, the same one history row, and zero `users` records. This demonstrates that a history row cannot silently bypass the existing-schema guard. The guard-test database is retained for review; no cleanup or rollback was performed.

## DB-VERIFY-02: current migration sequence and normal database inventory

The current ordered sequence is `0001-initial-schema.js`, `0002-interview-resume.js`, and `0003-chat-client-message-id.js`. Migration `0002` adds three nullable resume fields to `interviews`. Migration `0003` adds nullable `messages.client_message_id` and a unique index on `(conversation_id, sender_id, client_message_id)`. These files are historical snapshots and were not edited during DB-VERIFY-02. Offline tests now compare the baseline plus forward migrations against current model metadata and check that all three versions run once in order.

An authorized **read-only** inspection of the normal local database connected to `interview_app` on `localhost:5433` as `postgres`, schema `public`, PostgreSQL 19.0. The session reported `transaction_read_only=on`. It found all eight baseline tables, 81 baseline application columns, matching enum values and baseline column definitions, but no `SequelizeMeta` table. It lacks all three resume fields, the chat client-message-ID field, and its retry index. Five unique definitions (`colleges.name`, `users.email`, `email_verifications.email`, `email_verifications.token`, and `password_resets.token`) each have three equivalent constraints instead of one. These redundant constraints are not evidence of missing uniqueness. Aggregate counts were two users, one college, and zero rows in the other six application tables. No row contents were inspected.

The approved isolated target `interviewlog_migration_test` on `127.0.0.1:55432` was also checked read-only. Its history has one row for each of `0001`, `0002`, and `0003`. It has the three resume fields, nullable `messages.client_message_id`, and `messages_sender_client_message_unique` on the intended three columns. Catalog differences between normal and isolated targets, excluding generated constraint names and redundant copies, were exactly those four forward-migration columns, the chat retry index, and migration history.

### Required plan before normal-database writes

1. Provision an inspection and migration role with only the required privileges; the current configured `postgres` role is a superuser. Keep credentials outside source control.
2. Take a secure backup of `interview_app`, restore it to a separate approved target, and verify that the restored schema and representative application behavior work.
3. Reconfirm the baseline schema and check existing records against any proposed new constraints. Review the redundant unique constraints separately; do not drop them as part of an unreviewed adoption.
4. Prepare a one-time, explicit baseline-history adoption step only after the restored and source schemas have been verified. Review its exact SQL, target identity, transaction, and failure procedure before approval. Do not run the initial migration against existing tables or insert `SequelizeMeta` rows automatically.
5. After baseline adoption is separately approved and verified, plan application of `0002` and `0003` through the guarded migration workflow or a reviewed normal-database migration procedure. Test on the restored target first, including repeat-run behavior and model compatibility.
6. Define backup restoration and incident steps before any normal-database write. Run only one migration process at a time; the runner does not serialize concurrent processes.

DB-VERIFY-02 performed no backup, adoption, migration, schema change, or application-data modification on the normal database. Local startup guidance is in [LOCAL_STARTUP.md](LOCAL_STARTUP.md).

## DB-02B normal database maintenance procedure

The DB-02A rehearsal command remains restricted to its restored rehearsal database. The separate `backend/scripts/adopt-normal-database.js` command accepts only `interview_app` on `localhost:5433` as `postgres`, with schema `public` and a verified loopback server address. It never loads `.env` automatically and never runs during application startup. Supply `NORMAL_DB_HOST`, `NORMAL_DB_PORT`, `NORMAL_DB_NAME`, `NORMAL_DB_USER`, `NORMAL_DB_PASS`, and `NORMAL_DB_CONFIRM_NAME` explicitly in the process environment. Keep the password outside tracked files and terminal output. `NORMAL_DB_CONFIRM_NAME` must be `interview_app`. From `backend`, use `npm.cmd run migrate:normal -- inspect` for read-only compatibility inspection.

The existing application configuration uses the PostgreSQL `postgres` superuser. The DB-02B command restricts target identity and permitted migration versions, but that role retains broad server privileges. Provisioning a least-privilege normal migration role is a separate, reviewed administration task; DB-02B did not change roles or grants.

Only after a write-free maintenance window, a fresh restricted custom-format backup, transactional restore to a fresh approved database, catalog/content comparison, and separate source-write approval, set `NORMAL_DB_ADOPTION_CONFIRM=I_AUTHORIZE_INTERVIEW_APP_BASELINE` and run `npm.cmd run migrate:normal -- adopt`. This checks the complete baseline schema and history inside a serializable transaction, takes a transaction-scoped advisory lock, and records only `0001-initial-schema.js`. A repeat adoption with that history already present is a no-op. It does not execute the initial table-creation migration against the existing database.

For forward migrations, set `NORMAL_DB_MIGRATION_CONFIRM=I_AUTHORIZE_INTERVIEW_APP_FORWARD_MIGRATIONS` and run `npm.cmd run migrate:normal -- apply`. Each invocation checks exact history/schema alignment and applies **at most one** next version: `0002-interview-resume.js`, then `0003-chat-client-message-id.js`. Run it a third time to prove no work remains. The disposable `migrate:apply` guard is unchanged and must not be used on the normal database. Keep only one migration runner active. No down migration is part of this procedure.

DB-02B backup approval covered `C:\Users\Hp\AppData\Local\InterviewLog\Backups\interview_app-20261221.dump`. It was created with PostgreSQL 19 `pg_dump -Fc --no-owner --no-acl`, retained outside the repository, and restored transactionally to fresh `interviewlog_db02b_restore` on isolated `127.0.0.1:55432`. The backup is 26,586 bytes with SHA-256 `F7D2FC44DD6906F6F1DA9356860FAB3DF3C6A2D61E03E1CCF4B80575B817BCE9`. The source and restore matched on 244 catalog entries and counts/content digests for all eight application tables. The source snapshot remained unchanged after the backup. Retain this archive and restrict access; do not commit it.

After separate final source-write approval, DB-02B rechecked `interview_app` identity (`postgres`, `public`, loopback port 5433), zero other database sessions, no Node backend process, and identical pre-write content digests. The scoped command recorded `0001` atomically. Two successive `apply` invocations recorded `0002` and `0003`; a third applied nothing. Read-only PostgreSQL inspection found one history row per version, four expected nullable columns, and the exact unique message retry index. Existing content digests for all eight tables remained identical before and after the writes. Normal backend and Vite startup then passed read-only HTTP availability checks (`/api/auth/me`: 401 without a session; `/login`: 200). SMTP transporter verification failed at startup; email delivery remains unverified and no message was sent during DB-02B.

If a future migration fails or history does not match the physical schema, leave the application stopped and inspect the target catalog and `SequelizeMeta` read-only. Migration DDL and Umzug's history recording can be separated by an interruption; do not blindly retry, delete history, drop tables, or run down migrations. Recovery requires a reviewed repair or restoration to a **new** database from the retained archive, followed by identity and content verification before any cutover. Do not overwrite `interview_app` automatically.

## Historical baseline notes

DB-02A rehearsed a custom-format backup and baseline adoption on a separately approved restored copy. It did not modify the original database. See [DATABASE_ADOPTION_REHEARSAL.md](DATABASE_ADOPTION_REHEARSAL.md) for the verified results and proposed DB-02B plan.

BASE-03 used the main disposable database for separately authorized application runtime checks. Its schema and one migration-history row remained intact; three identified synthetic users and colleges were retained. See [RUNTIME_BASELINE.md](RUNTIME_BASELINE.md) for the runtime setup, fixture inventory, and post-run catalog counts. The original application database remained outside scope.

### Existing database adoption planning only

For the original database, first obtain separate authorization for a connection and verify database, host, port, current role and server identity. Provision a read-only inspection role limited to catalog and schema reads. Produce an authorized schema-only inventory of tables, columns, types, enum labels, defaults, constraints and indexes. Create a secure backup under an approved retention and access plan, then restore it into an isolated target and check that the restore is usable. Compare the inventory and restored schema to this baseline, including record-level checks for values that would violate candidate constraints or non-null requirements. Document every difference. If fully compatible, prepare a separately reviewed baseline-history adoption action; never insert history merely because table names match. Handle drift with reviewed, forward-only migrations that preserve existing records. Agree on a restore and incident procedure before any approved schema or history write. This task performs none of these actions against the original database.
