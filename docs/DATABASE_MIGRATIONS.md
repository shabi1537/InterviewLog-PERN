# Database migration baseline (DB-01B.1)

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
