const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Sequelize } = require('sequelize');
const { memoryStorage } = require('umzug');
const migration = require('../migrations/0001-initial-schema');
const resumeMigration = require('../migrations/0002-interview-resume');
const chatMigration = require('../migrations/0003-chat-client-message-id');
const collegeMigration = require('../migrations/0004-college-directory');
const runner = require('../migrations/runner');
const normal = require('../scripts/adopt-normal-database');

const migrationFiles = () => fs.readdirSync(path.join(__dirname, '..', 'migrations'))
    .filter((name) => /^\d{4}-[a-z0-9-]+\.js$/.test(name)).sort();

test('normal adoption target rejects missing, renamed, or redirected configuration before connecting', async () => {
    const valid = {
        NORMAL_DB_HOST: 'localhost', NORMAL_DB_PORT: '5433',
        NORMAL_DB_NAME: 'interview_app', NORMAL_DB_USER: 'postgres',
        NORMAL_DB_PASS: 'synthetic-only', NORMAL_DB_CONFIRM_NAME: 'interview_app',
    };
    assert.throws(() => normal.requireTarget({}), /configuration missing/);
    for (const [key, value] of [
        ['NORMAL_DB_HOST', '127.0.0.1'], ['NORMAL_DB_PORT', '5432'],
        ['NORMAL_DB_NAME', 'other'], ['NORMAL_DB_USER', 'other'],
        ['NORMAL_DB_CONFIRM_NAME', 'other'],
    ]) {
        assert.throws(() => normal.requireTarget({ ...valid, [key]: value }), /does not match/);
    }
    assert.deepEqual(normal.requireTarget(valid), {
        host: 'localhost', port: 5433, name: 'interview_app',
        user: 'postgres', password: 'synthetic-only',
    });
    await assert.rejects(normal.run('adopt', valid), /confirmation is required/);
    await assert.rejects(normal.run('apply', valid), /confirmation is required/);
    await assert.rejects(normal.run('apply', {
        ...valid, NORMAL_DB_MIGRATION_CONFIRM: 'I_AUTHORIZE_INTERVIEW_APP_FORWARD_MIGRATIONS',
    }), /college directory migration confirmation is required/);
});

async function forwardChanges() {
    const columns = new Map();
    const indexes = new Map();
    const queryInterface = {
        async addColumn(table, field, definition, options) {
            assert.equal(options.transaction, 'synthetic-transaction');
            if (!columns.has(table)) columns.set(table, {});
            assert.ok(!Object.hasOwn(columns.get(table), field), `${table}.${field} added twice`);
            columns.get(table)[field] = definition;
        },
        async addIndex(table, fields, options) {
            assert.equal(options.transaction, 'synthetic-transaction');
            if (!indexes.has(table)) indexes.set(table, []);
            indexes.get(table).push({ name: options.name, fields, unique: Boolean(options.unique) });
        },
        async removeConstraint() {},
    };
    const sequelize = { transaction: async (callback) => callback('synthetic-transaction'),
        query: async (sql) => sql.includes('SELECT con.conname') ? [{ name: 'colleges_name_key' }] : [] };
    for (const step of [resumeMigration, chatMigration, collegeMigration]) {
        await step.up({ context: { queryInterface, sequelize } });
    }
    return { columns, indexes };
}

function declaredModels() {
    const sequelize = new Sequelize('synthetic', 'synthetic', 'synthetic', { dialect: 'postgres', logging: false });
    const models = {};
    const directory = path.join(__dirname, '..', 'models');
    for (const file of fs.readdirSync(directory).filter((name) => name.endsWith('.model.js'))) {
        const model = require(path.join(directory, file)).initModel(sequelize);
        models[model.name] = model;
    }
    for (const model of Object.values(models)) model.associate?.(models);
    return models;
}

test('MIG-TEST-01 versioned files are discovered in deterministic order', async () => {
    const files = migrationFiles();
    assert.deepEqual(files.slice(0, 3), [
        '0001-initial-schema.js', '0002-interview-resume.js', '0003-chat-client-message-id.js',
    ]);
    assert.deepEqual(runner.listMigrationFiles(), files);
    const sequelize = new Sequelize('synthetic', 'synthetic', 'synthetic', { dialect: 'postgres', logging: false });
    try {
        const discovered = await runner.createMigrator(sequelize).migrations();
        assert.deepEqual(discovered.map(({ name }) => name), files);
    } finally {
        await sequelize.close();
    }
});

test('MIG-TEST-02 baseline and forward migrations contain every declared application table and column', async () => {
    const models = declaredModels();
    const forward = await forwardChanges();
    const declared = Object.values(models).map((model) => model.getTableName()).sort();
    assert.deepEqual(migration.applicationTables.slice().sort(), declared);
    for (const model of Object.values(models)) {
        const table = migration.schema.find((entry) => entry.table === model.getTableName());
        const fields = Object.values(model.rawAttributes).map((attribute) => attribute.field).sort();
        for (const field of Object.keys(forward.columns.get(table.table) || {})) {
            assert.ok(!Object.hasOwn(table.columns, field), `${table.table}.${field} already in baseline`);
        }
        const combined = { ...table.columns, ...forward.columns.get(table.table) };
        assert.deepEqual(Object.keys(combined).sort(), fields, model.name);
    }
    assert.deepEqual([...forward.columns.keys()].sort(), ['colleges', 'email_verifications', 'interviews', 'messages']);
    assert.deepEqual(Object.keys(forward.columns.get('interviews')).sort(), Object.keys(resumeMigration.columns).sort());
    assert.deepEqual(Object.keys(forward.columns.get('messages')), ['client_message_id']);
});

test('RES-01 nullable resume columns match the Interview model without changing the baseline', async () => {
    const model = declaredModels().Interview;
    for (const [name, definition] of Object.entries(resumeMigration.columns)) {
        const attribute = model.rawAttributes[name];
        assert.ok(attribute, name);
        assert.equal(definition.type.toString(), attribute.type.toString(), name);
        assert.equal(definition.allowNull, attribute.allowNull, name);
    }
    await assert.rejects(resumeMigration.down(), /Forward-only/);
});

test('CHAT-02 adds nullable client message ID and one unique retry index without changing the baseline', async () => {
    const forward = await forwardChanges();
    const field = forward.columns.get('messages').client_message_id;
    const model = declaredModels().Message.rawAttributes.client_message_id;
    assert.equal(field.type.toString(), model.type.toString());
    assert.equal(field.allowNull, true);
    assert.deepEqual(forward.indexes.get('messages'), [{
        name: 'messages_sender_client_message_unique',
        fields: ['conversation_id', 'sender_id', 'client_message_id'], unique: true,
    }]);
    await assert.rejects(chatMigration.down(), /Forward-only/);
});

test('MIG-TEST-03 create operations follow foreign-key dependency order', async () => {
    const created = [];
    const queryInterface = {
        async showAllTables() { return []; },
        async createTable(name, columns, options) {
            assert.equal(options.transaction, 'synthetic-transaction');
            for (const column of Object.values(columns)) {
                if (column.references) assert.ok(created.includes(column.references.model), `${name} needs ${column.references.model}`);
            }
            created.push(name);
        },
        async addIndex() {},
    };
    const sequelize = { transaction: async (callback) => callback('synthetic-transaction') };
    await migration.up({ context: { queryInterface, sequelize } });
    assert.deepEqual(created, migration.applicationTables);
});

test('MIG-TEST-04 important column types, nullability, defaults and references match models', async () => {
    const forward = await forwardChanges();
    for (const model of Object.values(declaredModels())) {
        const table = model.getTableName();
        const columns = { ...migration.schema.find((entry) => entry.table === table).columns, ...forward.columns.get(table) };
        for (const attribute of Object.values(model.rawAttributes)) {
            const actual = columns[attribute.field];
            const normalizedType = model.sequelize.normalizeDataType(actual.type);
            assert.equal(normalizedType.toString(), attribute.type.toString(), `${model.name}.${attribute.field} type`);
            assert.deepEqual(normalizedType.options, attribute.type.options, `${model.name}.${attribute.field} type options`);
            assert.equal(actual.allowNull, attribute.allowNull, `${model.name}.${attribute.field} nullability`);
            assert.equal(Boolean(actual.primaryKey), Boolean(attribute.primaryKey), `${model.name}.${attribute.field} primary key`);
            if (model.name !== 'College' || attribute.field !== 'name')
                assert.equal(Boolean(actual.unique), Boolean(attribute.unique), `${model.name}.${attribute.field} unique`);
            assert.deepEqual(actual.references, attribute.references, `${model.name}.${attribute.field} reference`);
            assert.equal(actual.onDelete, attribute.onDelete, `${model.name}.${attribute.field} delete action`);
            assert.equal(actual.onUpdate, attribute.onUpdate, `${model.name}.${attribute.field} update action`);
            // UUIDV4 is an application-side generator and is intentionally absent from SQL.
            if (attribute.primaryKey) assert.equal(actual.defaultValue, undefined);
            else if (attribute.defaultValue?.val) assert.equal(actual.defaultValue?.val, attribute.defaultValue.val);
            else assert.equal(actual.defaultValue, attribute.defaultValue, `${model.name}.${attribute.field} default`);
        }
    }
});

test('MIG-TEST-05 enums and declared indexes match initialized model metadata', async () => {
    const forward = await forwardChanges();
    for (const model of Object.values(declaredModels())) {
        const table = migration.schema.find((entry) => entry.table === model.getTableName());
        const columns = { ...table.columns, ...forward.columns.get(table.table) };
        for (const attribute of Object.values(model.rawAttributes)) {
            if (attribute.type.values) {
                assert.deepEqual(columns[attribute.field].type.values, attribute.type.values, `${model.name}.${attribute.field}`);
            }
        }
        const indexes = [...(table.indexes || []).map(({ name, fields, unique }) => ({ name, fields, unique: Boolean(unique) })),
            ...(forward.indexes.get(table.table) || [])];
        const declared = model.options.indexes.map(({ name, fields, unique }) => ({ name, fields, unique: Boolean(unique) }));
        assert.deepEqual(indexes, declared, model.name);
    }
});

test('MIG-TEST-06 offline inspection discovers files without a database target', () => {
    assert.deepEqual(runner.listMigrationFiles(), migrationFiles());
    assert.ok(!require.cache[require.resolve('../config/env.js')]);
});

test('MIG-TEST-07 missing or ambiguous target configuration is rejected', () => {
    assert.throws(() => runner.requireDisposableTarget({}), /MIGRATION_DB_HOST/);
    const target = {
        MIGRATION_DB_HOST: '127.0.0.1', MIGRATION_DB_PORT: '5432',
        MIGRATION_DB_NAME: 'interviewlog_disposable', MIGRATION_DB_USER: 'synthetic',
        MIGRATION_DB_PASS: 'synthetic', MIGRATION_EXPECTED_DB_NAME: 'different',
        MIGRATION_DISPOSABLE_CONFIRM: 'I_AUTHORIZE_DISPOSABLE_DATABASE',
    };
    assert.throws(() => runner.requireDisposableTarget(target), /does not match/);
    target.MIGRATION_EXPECTED_DB_NAME = target.MIGRATION_DB_NAME;
    delete target.MIGRATION_DISPOSABLE_CONFIRM;
    assert.throws(() => runner.requireDisposableTarget(target), /confirmation/);
    target.MIGRATION_DISPOSABLE_CONFIRM = 'I_AUTHORIZE_DISPOSABLE_DATABASE';
    target.DB_NAME = target.MIGRATION_DB_NAME;
    assert.throws(() => runner.requireDisposableTarget(target), /application database/);
    delete target.DB_NAME;
    target.MIGRATION_DB_HOST = 'example.invalid';
    assert.throws(() => runner.requireDisposableTarget(target), /loopback/);
    target.MIGRATION_DB_HOST = '127.0.0.1';
    delete target.MIGRATION_DB_PASS;
    assert.throws(() => runner.requireDisposableTarget(target), /explicit password or approved local pgpass/);
});

test('MIG-TEST-08 ordinary startup does not synchronize schema', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    assert.ok(!source.includes('syncDB'));
});

test('MIG-TEST-09 pre-existing application tables are rejected before schema creation', async () => {
    let createCalls = 0;
    const queryInterface = {
        async showAllTables() { return ['users']; },
        async createTable() { createCalls++; },
        async addIndex() { createCalls++; },
    };
    await assert.rejects(runner.assertSafeMigrationState({ getQueryInterface: () => queryInterface }), /schema adoption/);
    await assert.rejects(
        migration.up({ context: { queryInterface, sequelize: { transaction: async (callback) => callback('synthetic') } } }),
        /schema adoption/,
    );
    assert.equal(createCalls, 0);
});

test('migration state requires a recorded initial version before allowing populated tables', async () => {
    const sequelize = {
        getQueryInterface: () => ({ showAllTables: async () => [...migration.applicationTables, 'SequelizeMeta'] }),
        query: async () => [],
    };
    await assert.rejects(runner.assertSafeMigrationState(sequelize), /schema adoption/);
    sequelize.query = async () => [{ name: '0001-initial-schema.js' }];
    await runner.assertSafeMigrationState(sequelize);
});

test('migration state rejects partial tables, unexpected tables, and orphan history', async () => {
    const sequelize = {
        getQueryInterface: () => ({ showAllTables: async () => ['users', 'SequelizeMeta'] }),
        query: async () => [{ name: '0001-initial-schema.js' }],
    };
    await assert.rejects(runner.assertSafeMigrationState(sequelize), /neither empty nor a complete/);
    sequelize.getQueryInterface = () => ({ showAllTables: async () => ['unexpected_table'] });
    await assert.rejects(runner.assertSafeMigrationState(sequelize), /neither empty nor a complete/);
    sequelize.getQueryInterface = () => ({ showAllTables: async () => ['SequelizeMeta'] });
    await assert.rejects(runner.assertSafeMigrationState(sequelize), /neither empty nor a complete/);
});

test('connected identity guard rejects a different database, port, role, or schema', async () => {
    const target = { name: 'interviewlog_migration_test', user: 'interviewlog_test_user', host: '127.0.0.1', port: 5432 };
    const identity = {
        database_name: target.name, role_name: target.user, session_role: target.user,
        schema_name: 'public', server_port: 5432, server_address: target.host,
        can_create: true, is_superuser: false,
    };
    const sequelize = { query: async () => [identity] };
    assert.equal(await runner.verifyConnectedTarget(sequelize, target), identity);
    for (const mismatch of [
        { database_name: 'other' }, { role_name: 'postgres' }, { session_role: 'postgres' },
        { schema_name: 'other' }, { server_port: 5433 }, { server_address: '127.0.0.2' },
        { can_create: false }, { is_superuser: true },
    ]) {
        sequelize.query = async () => [{ ...identity, ...mismatch }];
        await assert.rejects(runner.verifyConnectedTarget(sequelize, target), /identity/);
    }
});

test('initial rollback refuses destructive table removal', async () => {
    await assert.rejects(migration.down(), /rollback is disabled/);
});

test('Umzug records every version and does not reapply them with offline storage', async () => {
    const created = [];
    const forwardIndexes = [];
    const queryInterface = {
        async showAllTables() { return []; },
        async createTable(name) { created.push(name); },
        async addIndex(table, fields, options) {
            if (options.name === 'messages_sender_client_message_unique') {
                assert.equal(table, 'messages');
                assert.deepEqual(fields, ['conversation_id', 'sender_id', 'client_message_id']);
                assert.equal(options.unique, true);
                assert.equal(options.transaction, 'synthetic-transaction');
                forwardIndexes.push(options.name);
            }
        },
        async addColumn(name, field, definition, options) {
            if (name === 'interviews') {
                assert.ok(Object.hasOwn(resumeMigration.columns, field));
            } else if (name === 'messages') {
                assert.equal(name, 'messages');
                assert.equal(field, 'client_message_id');
                assert.equal(definition.type.toString(), declaredModels().Message.rawAttributes.client_message_id.type.toString());
            } else {
                assert.ok(['colleges', 'email_verifications'].includes(name));
            }
            assert.equal(definition.allowNull, true);
            assert.equal(options.transaction, 'synthetic-transaction');
            created.push(field);
        },
        async removeConstraint(name) { assert.equal(name, 'colleges'); },
    };
    const sequelize = {
        getQueryInterface: () => queryInterface,
        transaction: async (callback) => callback('synthetic-transaction'),
        query: async (sql) => sql.includes('SELECT con.conname') ? [{ name: 'colleges_name_key' }] : [],
    };
    const migrator = runner.createMigrator(sequelize, memoryStorage());
    assert.deepEqual((await migrator.up()).map(({ name }) => name), migrationFiles());
    const expected = [...migration.applicationTables, ...Object.keys(resumeMigration.columns), 'client_message_id',
        ...Object.keys(collegeMigration.collegeColumns), 'college_id'];
    assert.deepEqual(created, expected);
    assert.deepEqual(forwardIndexes, ['messages_sender_client_message_unique']);
    assert.deepEqual(await migrator.up(), []);
    assert.deepEqual(created, expected);
    assert.deepEqual(forwardIndexes, ['messages_sender_client_message_unique']);
});

test('a schema operation failure stops the migration before later tables', async () => {
    const created = [];
    const queryInterface = {
        async showAllTables() { return []; },
        async createTable(name) {
            created.push(name);
            if (name === 'users') throw new Error('synthetic SQL failure');
        },
        async addIndex() {},
    };
    const sequelize = { transaction: async (callback) => callback('synthetic-transaction') };
    await assert.rejects(migration.up({ context: { queryInterface, sequelize } }), /synthetic SQL failure/);
    assert.deepEqual(created, ['colleges', 'users']);
});

test('a history-write failure is surfaced for investigation', async () => {
    const created = [];
    const queryInterface = {
        async showAllTables() { return []; },
        async createTable(name) { created.push(name); },
        async addIndex() {},
    };
    const sequelize = {
        getQueryInterface: () => queryInterface,
        transaction: async (callback) => callback('synthetic-transaction'),
    };
    const storage = {
        async executed() { return []; },
        async logMigration() { throw new Error('synthetic history failure'); },
        async unlogMigration() {},
    };
    await assert.rejects(runner.createMigrator(sequelize, storage).up(), /synthetic history failure/);
    assert.deepEqual(created, migration.applicationTables);
});
