// DB-02B: one explicitly named local application database; never loaded at startup.
const { Sequelize, DataTypes, QueryTypes, Transaction } = require('sequelize');
const { createMigrator, assertSafeMigrationState, listMigrationFiles } = require('../migrations/runner');
const { inspectBaseline, BASELINE } = require('./adopt-baseline-rehearsal');

const TARGET = Object.freeze({ host: 'localhost', port: 5433, name: 'interview_app', user: 'postgres' });
const FORWARD = ['0002-interview-resume.js', '0003-chat-client-message-id.js', '0004-college-directory.js'];

function requireTarget(environment = process.env) {
    const required = ['NORMAL_DB_HOST', 'NORMAL_DB_PORT', 'NORMAL_DB_NAME',
        'NORMAL_DB_USER', 'NORMAL_DB_PASS', 'NORMAL_DB_CONFIRM_NAME'];
    for (const key of required) if (!environment[key]) throw new Error(`Normal target configuration missing: ${key}`);
    if (environment.NORMAL_DB_HOST !== TARGET.host || Number(environment.NORMAL_DB_PORT) !== TARGET.port ||
        environment.NORMAL_DB_NAME !== TARGET.name || environment.NORMAL_DB_USER !== TARGET.user ||
        environment.NORMAL_DB_CONFIRM_NAME !== TARGET.name) {
        throw new Error('Normal target does not match the reviewed local application database');
    }
    return { ...TARGET, password: environment.NORMAL_DB_PASS };
}

async function verifyIdentity(sequelize) {
    const [row] = await sequelize.query(`SELECT current_database() AS database_name,
        current_user AS role_name, session_user AS session_role, current_schema() AS schema_name,
        host(inet_server_addr()) AS server_address, inet_server_port() AS server_port,
        has_schema_privilege(current_user, current_schema(), 'CREATE') AS can_create,
        current_setting('transaction_read_only') AS read_only`, { type: QueryTypes.SELECT });
    if (!row || row.database_name !== TARGET.name || row.role_name !== TARGET.user ||
        row.session_role !== TARGET.user || row.schema_name !== 'public' ||
        !['127.0.0.1', '::1'].includes(row.server_address) ||
        Number(row.server_port) !== TARGET.port || !row.can_create) {
        throw new Error('Normal target identity, schema, port or role did not match');
    }
    return row;
}

async function history(sequelize, transaction) {
    const rows = await sequelize.query('SELECT "name" FROM "SequelizeMeta" ORDER BY "name"',
        { type: QueryTypes.SELECT, transaction });
    return rows.map(({ name }) => name);
}

async function forwardState(sequelize) {
    await assertSafeMigrationState(sequelize);
    const applied = await history(sequelize);
    const expected = [BASELINE, ...FORWARD];
    if (applied.length < 1 || applied.length > expected.length ||
        applied.some((name, index) => name !== expected[index])) {
        throw new Error('Normal migration history is not the expected ordered prefix');
    }
    const columns = await sequelize.query(`SELECT c.relname AS table_name, a.attname AS name,
        format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS not_null,
        pg_get_expr(d.adbin,d.adrelid) AS default_expression
        FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
        LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
        WHERE n.nspname='public' AND c.relname IN ('interviews','messages','colleges','email_verifications')
          AND a.attname IN ('resume_public_id','resume_filename','resume_size_bytes','client_message_id',
            'aishe_code','state_name','district_name','institution_category','directory_source','source_survey_year','college_id')`,
    { type: QueryTypes.SELECT });
    const actual = new Map(columns.map((row) => [`${row.table_name}.${row.name}`, row]));
    const definitions = [
        ['interviews.resume_public_id', 'text'],
        ['interviews.resume_filename', 'character varying(255)'],
        ['interviews.resume_size_bytes', 'integer'],
        ['messages.client_message_id', 'uuid'],
    ];
    definitions.forEach(([key, type], index) => {
        const shouldExist = index < 3 ? applied.length >= 2 : applied.length >= 3;
        const row = actual.get(key);
        if (Boolean(row) !== shouldExist || (row &&
            (row.type !== type || row.not_null || row.default_expression !== null))) {
            throw new Error(`Normal migration schema/history mismatch: ${key}`);
        }
    });
    for (const [key, type] of [
        ['colleges.aishe_code', 'text'], ['colleges.state_name', 'text'],
        ['colleges.district_name', 'text'], ['colleges.institution_category', 'text'],
        ['colleges.directory_source', 'text'], ['colleges.source_survey_year', 'integer'],
        ['email_verifications.college_id', 'uuid'],
    ]) {
        const row = actual.get(key);
        if (Boolean(row) !== (applied.length >= 4) || (row &&
            (row.type !== type || row.not_null || row.default_expression !== null)))
            throw new Error(`Normal migration schema/history mismatch: ${key}`);
    }
    const indexes = await sequelize.query(`SELECT indexdef FROM pg_indexes
        WHERE schemaname='public' AND tablename='messages'
          AND indexname='messages_sender_client_message_unique'`, { type: QueryTypes.SELECT });
    const indexExpected = 'CREATE UNIQUE INDEX messages_sender_client_message_unique ON public.messages USING btree (conversation_id, sender_id, client_message_id)';
    if (indexes.length !== (applied.length >= 3 ? 1 : 0) ||
        (indexes.length && indexes[0].indexdef !== indexExpected)) {
        throw new Error('Normal migration schema/history mismatch: message retry index');
    }
    const collegeIndexes = await sequelize.query(`SELECT indexname, indexdef FROM pg_indexes
        WHERE schemaname='public' AND tablename='colleges' AND indexname IN
        ('colleges_aishe_code_unique','colleges_directory_name_id','colleges_name_trgm',
         'colleges_state_name_trgm','colleges_district_name_trgm')`, { type: QueryTypes.SELECT });
    if (collegeIndexes.length !== (applied.length >= 4 ? 5 : 0) ||
        collegeIndexes.some((row) => row.indexname === 'colleges_aishe_code_unique' &&
            !row.indexdef.includes('CREATE UNIQUE INDEX')))
        throw new Error('Normal migration schema/history mismatch: college directory indexes');
    const nameConstraints = await sequelize.query(`SELECT count(*)::integer AS count FROM pg_constraint con
        JOIN pg_class tbl ON tbl.oid=con.conrelid JOIN pg_namespace ns ON ns.oid=tbl.relnamespace
        WHERE ns.nspname='public' AND tbl.relname='colleges' AND con.contype='u'
          AND pg_get_constraintdef(con.oid)='UNIQUE (name)'`, { type: QueryTypes.SELECT });
    if ((nameConstraints[0].count === 0) !== (applied.length >= 4))
        throw new Error('Normal migration schema/history mismatch: college name uniqueness');
    return applied;
}

async function run(command, environment = process.env) {
    if (!['inspect', 'adopt', 'apply'].includes(command)) throw new Error('Use inspect, adopt or apply');
    const target = requireTarget(environment);
    if (command === 'adopt' && environment.NORMAL_DB_ADOPTION_CONFIRM !== 'I_AUTHORIZE_INTERVIEW_APP_BASELINE') {
        throw new Error('Explicit normal baseline adoption confirmation is required');
    }
    if (command === 'apply' && environment.NORMAL_DB_MIGRATION_CONFIRM !== 'I_AUTHORIZE_INTERVIEW_APP_FORWARD_MIGRATIONS') {
        throw new Error('Explicit normal forward migration confirmation is required');
    }
    // The old confirmation covered only 0002 and 0003. Version 0004 needs its own approval.
    if (command === 'apply' && environment.NORMAL_DB_DIRECTORY_MIGRATION_CONFIRM !==
        'I_AUTHORIZE_INTERVIEW_APP_COLLEGE_DIRECTORY')
        throw new Error('Explicit normal college directory migration confirmation is required');
    const sequelize = new Sequelize(target.name, target.user, target.password, {
        host: target.host, port: target.port, dialect: 'postgres', logging: false,
    });
    try {
        await verifyIdentity(sequelize);
        if (command === 'inspect') {
            const tables = await sequelize.getQueryInterface().showAllTables();
            if (tables.includes('SequelizeMeta')) return { applied: await forwardState(sequelize) };
            return await sequelize.transaction({ readOnly: true }, async (transaction) => {
                const state = await inspectBaseline(sequelize, transaction);
                return { baselineCompatible: true, hasHistory: state.hasHistory,
                    redundantUniqueConstraints: state.redundantUniqueConstraints };
            });
        }
        if (command === 'adopt') {
            return await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE }, async (transaction) => {
                await sequelize.query('SELECT pg_advisory_xact_lock(2102, 1)', { transaction });
                const tables = await sequelize.getQueryInterface().showAllTables({ transaction });
                if (tables.includes('SequelizeMeta')) {
                    await forwardState(sequelize);
                    return { alreadyRecorded: true };
                }
                const state = await inspectBaseline(sequelize, transaction);
                if (state.hasHistory) throw new Error('Normal migration history changed during adoption');
                await sequelize.getQueryInterface().createTable('SequelizeMeta', {
                    name: { type: DataTypes.STRING(255), allowNull: false, unique: true, primaryKey: true },
                }, { transaction });
                await sequelize.query('INSERT INTO "SequelizeMeta" ("name") VALUES ($1)',
                    { bind: [BASELINE], transaction });
                return { recorded: BASELINE };
            });
        }
        if (listMigrationFiles().join('|') !== [BASELINE, ...FORWARD].join('|')) {
            throw new Error('Normal migration file set changed from the reviewed four versions');
        }
        const applied = await forwardState(sequelize);
        if (applied.length === 1) await inspectBaseline(sequelize);
        if (applied.length === 4) return { applied: [] };
        const next = FORWARD[applied.length - 1];
        const result = await createMigrator(sequelize).up({ migrations: [next] });
        const after = await forwardState(sequelize);
        if (after.length !== applied.length + 1 || after.at(-1) !== next) {
            throw new Error('Normal migration did not reach the expected history and schema state');
        }
        return { applied: result.map(({ name }) => name) };
    } finally {
        await sequelize.close();
    }
}

if (require.main === module) run(process.argv[2]).then((result) => {
    process.stdout.write(`${JSON.stringify(result)}\n`);
}).catch((error) => {
    const safe = /^(Normal |Explicit normal|Use inspect|Baseline incompatible:|Migration refused:)/.test(error.message);
    process.stderr.write(`${safe ? error.message : 'Normal database operation failed; inspect catalog and history before retrying'}\n`);
    process.exitCode = 1;
});

module.exports = { requireTarget, verifyIdentity, run };
