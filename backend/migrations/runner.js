const fs = require('node:fs');
const { Sequelize, QueryTypes } = require('sequelize');
const { Umzug, SequelizeStorage } = require('umzug');
const { applicationTables } = require('./0001-initial-schema');

const directory = __dirname;
const requiredTargetKeys = [
    'MIGRATION_DB_HOST', 'MIGRATION_DB_PORT', 'MIGRATION_DB_NAME',
    'MIGRATION_DB_USER', 'MIGRATION_DB_PASS', 'MIGRATION_EXPECTED_DB_NAME',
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

async function assertSafeMigrationState(sequelize) {
    const found = (await sequelize.getQueryInterface().showAllTables()).map(normalizeTableName);
    const conflicts = applicationTables.filter((table) => found.includes(table));
    if (conflicts.length) {
        if (found.includes('SequelizeMeta')) {
            const recorded = await sequelize.query(
                'SELECT "name" FROM "SequelizeMeta" WHERE "name" = $1',
                { bind: ['0001-initial-schema.js'], type: QueryTypes.SELECT },
            );
            if (recorded.some((row) => row.name === '0001-initial-schema.js')) return;
        }
        throw new Error(`Migration refused: application tables already exist (${conflicts.join(', ')}), without a verified initial migration record. Verify schema adoption first.`);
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
    assertSafeMigrationState,
    applyToDisposableTarget,
};
