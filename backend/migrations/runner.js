const fs = require('node:fs');
const path = require('node:path');
const { Sequelize, QueryTypes } = require('sequelize');
const { Umzug, SequelizeStorage } = require('umzug');
const { applicationTables } = require('./0001-initial-schema');

const directory = __dirname;
const requiredTargetKeys = [
    'MIGRATION_DB_HOST', 'MIGRATION_DB_PORT', 'MIGRATION_DB_NAME',
    'MIGRATION_DB_USER', 'MIGRATION_EXPECTED_DB_NAME',
];

function listMigrationFiles() {
    return fs.readdirSync(directory)
        .filter((name) => /^\d{4}-[a-z0-9-]+\.js$/.test(name))
        .sort();
}

function requireDisposableTarget(environment = process.env) {
    for (const key of requiredTargetKeys) {
        if (!environment[key]) throw new Error(`Migration target configuration missing: ${key}`);
    }
    if (environment.MIGRATION_EXPECTED_DB_NAME !== environment.MIGRATION_DB_NAME) {
        throw new Error('Migration target confirmation does not match the configured database name');
    }
    if (environment.MIGRATION_DISPOSABLE_CONFIRM !== 'I_AUTHORIZE_DISPOSABLE_DATABASE') {
        throw new Error('Explicit disposable database confirmation is required');
    }
    if (environment.DB_NAME && environment.DB_NAME === environment.MIGRATION_DB_NAME) {
        throw new Error('Migration target matches the configured application database name');
    }
    if (!['127.0.0.1', '::1'].includes(environment.MIGRATION_DB_HOST)) {
        throw new Error('Migration target must use a numeric loopback address');
    }
    if (!environment.MIGRATION_DB_PASS) {
        if (environment.MIGRATION_USE_PGPASS !== 'I_USE_LOCAL_PGPASS' || environment.PGPASSWORD) {
            throw new Error('Migration target requires an explicit password or approved local pgpass mode');
        }
        const passFile = environment.PGPASSFILE ||
            (environment.APPDATA && path.join(environment.APPDATA, 'postgresql', 'pgpass.conf'));
        const repositoryRoot = path.resolve(__dirname, '..', '..');
        if (!passFile || !fs.existsSync(passFile) ||
            path.resolve(passFile).toLowerCase().startsWith(`${repositoryRoot.toLowerCase()}${path.sep}`)) {
            throw new Error('Migration target requires a pgpass file outside the repository');
        }
    }
    const port = Number(environment.MIGRATION_DB_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Migration database port must be an integer from 1 to 65535');
    }
    return {
        host: environment.MIGRATION_DB_HOST,
        port,
        name: environment.MIGRATION_DB_NAME,
        user: environment.MIGRATION_DB_USER,
        password: environment.MIGRATION_DB_PASS,
    };
}

function createMigrator(sequelize, storage = new SequelizeStorage({ sequelize })) {
    return new Umzug({
        migrations: { glob: ['[0-9][0-9][0-9][0-9]-*.js', { cwd: directory }] },
        context: { queryInterface: sequelize.getQueryInterface(), sequelize },
        storage,
        logger: undefined,
    });
}

function normalizeTableName(table) {
    return typeof table === 'string' ? table : table.tableName || table.name;
}

async function verifyConnectedTarget(sequelize, target) {
    const [identity] = await sequelize.query(`
        SELECT current_database() AS database_name,
               current_user AS role_name,
               session_user AS session_role,
               current_schema() AS schema_name,
               current_setting('search_path') AS search_path,
               current_setting('server_version') AS server_version,
               host(inet_server_addr()) AS server_address,
               inet_server_port() AS server_port,
               has_schema_privilege(current_user, current_schema(), 'CREATE') AS can_create,
               (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) AS is_superuser
    `, { type: QueryTypes.SELECT });
    if (!identity || identity.database_name !== target.name ||
        identity.role_name !== target.user || identity.session_role !== target.user ||
        identity.schema_name !== 'public' || Number(identity.server_port) !== target.port ||
        identity.server_address !== target.host ||
        identity.is_superuser || !identity.can_create) {
        throw new Error('Migration target identity, schema, privileges, or role did not match the approved disposable target');
    }
    return identity;
}

async function assertSafeMigrationState(sequelize) {
    const found = (await sequelize.getQueryInterface().showAllTables()).map(normalizeTableName);
    if (found.length === 0) return;
    const expected = new Set([...applicationTables, 'SequelizeMeta']);
    if (found.length !== expected.size || found.some((table) => !expected.has(table))) {
        throw new Error('Migration refused: target schema is neither empty nor a complete recorded baseline. Verify schema adoption first.');
    }
    const recorded = await sequelize.query(
        'SELECT "name" FROM "SequelizeMeta" WHERE "name" = $1',
        { bind: ['0001-initial-schema.js'], type: QueryTypes.SELECT },
    );
    if (recorded.length !== 1 || recorded[0].name !== '0001-initial-schema.js') {
        throw new Error('Migration refused: complete baseline tables exist without a single initial migration record. Verify schema adoption first.');
    }
}

async function applyToDisposableTarget(environment = process.env) {
    const target = requireDisposableTarget(environment);
    const sequelize = new Sequelize(target.name, target.user, target.password, {
        host: target.host,
        port: target.port,
        dialect: 'postgres',
        logging: false,
    });
    try {
        await verifyConnectedTarget(sequelize, target);
        // This read-only check runs before Umzug can create its history table.
        await assertSafeMigrationState(sequelize);
        return await createMigrator(sequelize).up();
    } finally {
        await sequelize.close();
    }
}

module.exports = {
    listMigrationFiles,
    requireDisposableTarget,
    createMigrator,
    verifyConnectedTarget,
    assertSafeMigrationState,
    applyToDisposableTarget,
};
