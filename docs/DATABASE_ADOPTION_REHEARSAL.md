# DB-02A backup, restore, and adoption rehearsal

## Scope and protected targets

Source `interview_app` at `localhost:5433` was read through a PostgreSQL 19.0 client with `default_transaction_read_only=on`. The approved isolated cluster was restarted on `127.0.0.1:55432`. A new database `interviewlog_adoption_rehearsal`, owned by non-superuser `interviewlog_test_user`, was created there. The original `interview_app` and existing `interviewlog_migration_test` databases received no writes. No application server or SMTP transport was launched for this rehearsal.

The approved custom-format backup is outside the repository at `C:\Users\Hp\AppData\Local\Temp\InterviewLog-DB02A\interview_app-20261221.dump`. Its folder and file ACLs allow only the local user, the task process account, SYSTEM, and Administrators. No credential is in the archive command line or tracked source. This is a **rehearsal backup in a temporary directory**; it is not the fresh, retained recovery backup required for DB-02B.

| Evidence | Result |
|---|---|
| `pg_dump` 19.0 custom archive | Exit 0; 26,586 bytes |
| SHA-256 | `F420CAC6F61F03B9B41B301AD635C4AEEDAA3D5B2F2A049E0DFE1B2A86963703` |
| `pg_restore -l` | Exit 0; eight table definitions and eight table-data sections |
| Empty restore target identity | Approved database, role, `public` schema, `127.0.0.1:55432`, CREATE privilege, non-superuser |
| `pg_restore --single-transaction --exit-on-error --no-owner --no-acl` | Exit 0; no restore errors |
| Source/restored catalog | 244 metadata lines matched exactly before adoption |
| Source/restored row counts and ID digests | Matched for all eight tables |

The backup snapshot contained one college, two users, one friendship, one conversation, and zero rows in the other four application tables. Neither row contents nor credentials were printed. The source was not paused, so DB-02B must take a fresh backup during a write-free maintenance window.

## Baseline compatibility and adoption

The restored schema matched the historical `0001-initial-schema.js` definition for exact application tables and columns, types, nullability, SQL defaults, primary and foreign keys, enum labels, and explicit indexes. Five unique definitions each had two redundant extra constraints; they preserve uniqueness and were left intact. The restored copy initially had no `SequelizeMeta` table.

The dedicated [rehearsal adoption command](../backend/scripts/adopt-baseline-rehearsal.js) accepts only `interviewlog_adoption_rehearsal` on `127.0.0.1:55432` as `interviewlog_test_user`. It requires the existing disposable-target confirmation and, for writes, `MIGRATION_ADOPTION_CONFIRM=I_AUTHORIZE_BASELINE_ADOPTION`. It verifies actual connected identity and checks the full baseline before creating `SequelizeMeta` and inserting `0001-initial-schema.js` in one serializable transaction. It refuses missing or unexpected objects, incompatible definitions, and unexpected history. Running adoption a second time reported an existing single baseline record and changed nothing. The command has no route into normal application startup.

The existing guarded `npm.cmd run migrate:apply` then applied `0002-interview-resume.js` and `0003-chat-client-message-id.js` to the restored copy. A second invocation applied nothing. Read-only verification found exactly one history row per version, all three nullable resume columns, nullable `messages.client_message_id`, and unique index `messages_sender_client_message_unique` on `(conversation_id, sender_id, client_message_id)`. Counts and ID digests for all eight tables remained unchanged. The existing PostgreSQL integration suite's catalog test and one transaction-rollback test exercised all eight current models and relationships: 2 passed. No real email, message, or resume upload was sent.

## Rehearsal commands and credential handling

The commands used PostgreSQL 19.0 binaries. The source password came from the ignored local backend configuration into a **process-only** environment variable. The isolated role password came from the existing external credential file into a process-only environment variable. Neither value was printed or stored in this document. The restore target name, host, port, and role were checked before any restore or migration write.

```powershell
# Source, after exact identity verification; password supplied privately in the process.
pg_dump.exe -w -Fc --no-owner --no-acl -h localhost -p 5433 -U postgres -d interview_app -f <approved-backup-path>

# Only after confirming the new target is absent, using the isolated cluster administrator.
createdb.exe -w -h 127.0.0.1 -p 55432 -U interviewlog_local_admin -O interviewlog_test_user -T template0 -E UTF8 interviewlog_adoption_rehearsal

# Only after confirming the new target is empty and has the approved connected identity.
pg_restore.exe -w --no-owner --no-acl --exit-on-error --single-transaction -h 127.0.0.1 -p 55432 -U interviewlog_test_user -d interviewlog_adoption_rehearsal <approved-backup-path>

# From backend, with explicit MIGRATION_DB_* target and confirmation variables.
node scripts/adopt-baseline-rehearsal.js inspect
node scripts/adopt-baseline-rehearsal.js adopt
npm.cmd run migrate:apply
npm.cmd run migrate:apply
```

These are procedural examples: `<approved-backup-path>` and credentials must be supplied securely for each run. Never point the rehearsal adoption command at `interview_app`. Do not use `--clean`, `--if-exists`, `sequelize.sync()`, or a destructive down migration to make a target fit.

## DB-02B: proposed normal-database execution and recovery

DB-02B requires new explicit approval and a separately reviewed production adoption mechanism. The rehearsal command is deliberately hard-locked to the restored target and cannot adopt the original database.

1. Schedule a maintenance window that prevents application writes, background jobs, and concurrent migration runners. Stop the normal backend before taking the final snapshot.
2. Verify the connected source identity (`interview_app`, host, port, role, schema, PostgreSQL version) and capture read-only schema metadata, row counts, and ID digests. Do not print private rows.
3. Create a **fresh**, access-restricted, retained custom-format backup outside Git. Record exit code, size, SHA-256, and `pg_restore -l` contents. Restore that fresh archive to a newly approved isolated database and verify catalog, counts, and ID digests. A successful dump without a successful restore is insufficient.
4. Recompare the current original schema against historical `0001` across columns, types, nullability, defaults, primary and foreign keys, unique definitions, enums, and indexes. Confirm migration history is absent and investigate any drift. Review the redundant unique constraints without removing them as part of adoption.
5. Review and approve a production-specific baseline adoption procedure that verifies the exact original target and compatibility again, then creates `SequelizeMeta` and records `0001` atomically. Do not run `0001` against existing tables or insert history solely to bypass the runner.
6. Apply `0002` and `0003` in order through a production-approved guarded migration path, one runner at a time. Verify one history row per version, the four new nullable columns, the chat retry index, current-model compatibility, and unchanged counts and ID digests. Re-run inspection to confirm no pending migration.
7. Start the normal backend and frontend only after catalog and smoke checks pass. Keep SMTP and external services configured for the intended normal environment; use synthetic accounts only when separately authorized.

**Interruption boundaries:** the baseline-history table and row are one transaction in the rehearsal. Each forward migration's schema changes are transactional, but Umzug records its history separately. If a process stops after schema commit and before history write, the database may have a column without its history row. Stop, capture identity and read-only catalog/history evidence, compare it with the backup and migration source, and prepare a reviewed recovery. Do not automatically rerun, drop columns, delete history, mark a version applied, or restore over the live database. If the original cannot be safely reconciled, keep the application stopped and use the verified backup under an approved restore procedure.
