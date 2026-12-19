const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { Sequelize } = require('sequelize');
const {
    requireDisposableTarget, verifyConnectedTarget, assertSafeMigrationState,
} = require('../../migrations/runner');
const { applicationTables } = require('../../migrations/0001-initial-schema');

// Fail before constructing a connection if this opt-in suite is invoked accidentally.
const target = requireDisposableTarget(process.env);
if (process.env.MIGRATION_INTEGRATION_CONFIRM !== 'I_AUTHORIZE_SYNTHETIC_WRITES') {
    throw new Error('Explicit synthetic-write integration test confirmation is required');
}

const sequelize = new Sequelize(target.name, target.user, target.password, {
    host: target.host, port: target.port, dialect: 'postgres', logging: false,
});
const models = {};

before(async () => {
    await verifyConnectedTarget(sequelize, target);
    await assertSafeMigrationState(sequelize);
    const tables = (await sequelize.getQueryInterface().showAllTables())
        .map((table) => typeof table === 'string' ? table : table.tableName || table.name)
        .sort();
    assert.deepEqual(tables, [...applicationTables, 'SequelizeMeta'].sort());
    const [history] = await sequelize.query('SELECT count(*)::integer AS count FROM "SequelizeMeta" WHERE "name" = $1', {
        bind: ['0001-initial-schema.js'], type: Sequelize.QueryTypes.SELECT,
    });
    assert.equal(history.count, 1);

    const directory = path.join(__dirname, '..', '..', 'models');
    for (const file of fs.readdirSync(directory).filter((name) => name.endsWith('.model.js'))) {
        const model = require(path.join(directory, file)).initModel(sequelize);
        models[model.name] = model;
    }
    for (const model of Object.values(models)) model.associate?.(models);
});

after(async () => { await sequelize.close(); });

async function inRollback(fn) {
    const transaction = await sequelize.transaction();
    try { return await fn(transaction); }
    finally { await transaction.rollback(); }
}

async function college(transaction) {
    return models.College.create({ name: `Synthetic College ${randomUUID()}` }, { transaction });
}

async function user(transaction, collegeId, email = `synthetic-${randomUUID()}@example.invalid`) {
    return models.User.create({
        full_name: 'Synthetic Student', email, password: 'synthetic-hash-only',
        start_date: '2024', end_date: '2026', branch: 'CSE', stream: 'Engineering',
        college_id: collegeId,
    }, { transaction });
}

function assertPgCode(expected) {
    return (error) => {
        assert.equal(error.parent?.code, expected, 'expected PostgreSQL constraint enforcement');
        return true;
    };
}

test('PostgreSQL catalog matches model columns, defaults, enums, keys, and indexes', async () => {
    const columns = await sequelize.query(`
        SELECT c.relname AS table_name, a.attname AS column_name,
               format_type(a.atttypid, a.atttypmod) AS data_type,
               a.attnotnull AS not_null, pg_get_expr(d.adbin, d.adrelid) AS default_expression,
               ic.datetime_precision
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
          LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
          LEFT JOIN information_schema.columns ic
            ON ic.table_schema = n.nspname AND ic.table_name = c.relname AND ic.column_name = a.attname
         WHERE n.nspname = current_schema() AND c.relkind = 'r'
    `, { type: Sequelize.QueryTypes.SELECT });
    const constraints = await sequelize.query(`
        SELECT c.relname AS table_name, p.contype AS kind, pg_get_constraintdef(p.oid) AS definition
          FROM pg_constraint p JOIN pg_class c ON c.oid = p.conrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = current_schema()
    `, { type: Sequelize.QueryTypes.SELECT });
    const indexes = await sequelize.query(`
        SELECT tablename AS table_name, indexname AS index_name, indexdef AS definition
          FROM pg_indexes WHERE schemaname = current_schema()
    `, { type: Sequelize.QueryTypes.SELECT });
    const enumRows = await sequelize.query(`
        SELECT t.typname AS type_name, e.enumlabel AS value
          FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
          JOIN pg_enum e ON e.enumtypid = t.oid
         WHERE n.nspname = current_schema()
         ORDER BY t.typname, e.enumsortorder
    `, { type: Sequelize.QueryTypes.SELECT });

    for (const model of Object.values(models)) {
        const table = model.getTableName();
        const actualColumns = columns.filter((row) => row.table_name === table);
        assert.deepEqual(actualColumns.map((row) => row.column_name).sort(),
            Object.values(model.rawAttributes).map((attribute) => attribute.field).sort(), table);
        const tableConstraints = constraints.filter((row) => row.table_name === table);
        for (const attribute of Object.values(model.rawAttributes)) {
            const label = `${table}.${attribute.field}`;
            const actual = actualColumns.find((row) => row.column_name === attribute.field);
            const expectedType = attribute.type.toString().toLowerCase().replace('varchar', 'character varying');
            assert.equal(actual.data_type, attribute.type.values ? `enum_${table}_${attribute.field}` : expectedType, `${label} type`);
            assert.equal(actual.not_null, attribute.allowNull === false || Boolean(attribute.primaryKey), `${label} nullability`);
            if (expectedType === 'timestamp with time zone') assert.equal(actual.datetime_precision, 6, `${label} precision`);
            if (attribute.primaryKey || attribute.defaultValue === undefined) {
                assert.equal(actual.default_expression, null, `${label} SQL default`);
            } else if (attribute.defaultValue?.val) {
                assert.equal(actual.default_expression?.toUpperCase(), attribute.defaultValue.val.toUpperCase(), `${label} SQL default`);
            } else if (typeof attribute.defaultValue === 'string') {
                assert.ok(actual.default_expression?.startsWith(`'${attribute.defaultValue}'`), `${label} SQL default`);
            } else {
                assert.equal(actual.default_expression, String(attribute.defaultValue), `${label} SQL default`);
            }
            if (attribute.type.values) {
                assert.deepEqual(enumRows.filter((row) => row.type_name === `enum_${table}_${attribute.field}`).map((row) => row.value),
                    attribute.type.values, `${label} enum values`);
            }
            if (attribute.primaryKey) assert.ok(tableConstraints.some((row) => row.kind === 'p' && row.definition === `PRIMARY KEY (${attribute.field})`), `${label} primary key`);
            if (attribute.unique === true) assert.ok(tableConstraints.some((row) => row.kind === 'u' && row.definition === `UNIQUE (${attribute.field})`), `${label} unique`);
            if (attribute.references) {
                const fk = tableConstraints.find((row) => row.kind === 'f' && row.definition.startsWith(`FOREIGN KEY (${attribute.field}) REFERENCES ${attribute.references.model}(${attribute.references.key})`));
                assert.ok(fk, `${label} foreign key`);
                assert.ok(fk.definition.includes(`ON UPDATE ${attribute.onUpdate}`), `${label} ON UPDATE`);
                assert.equal(fk.definition.includes('ON DELETE CASCADE'), attribute.onDelete === 'CASCADE', `${label} ON DELETE`);
            }
        }
        for (const index of model.options.indexes) {
            const actual = indexes.find((row) => row.table_name === table && row.index_name === index.name);
            assert.ok(actual, `${table}.${index.name} index`);
            assert.equal(actual.definition.startsWith('CREATE UNIQUE INDEX'), Boolean(index.unique), `${index.name} uniqueness`);
            assert.ok(actual.definition.includes(`(${index.fields.join(', ')})`), `${index.name} columns`);
        }
    }
});

test('all eight production models create synthetic records and resolve relationships', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        const b = await user(transaction, c.id);
        assert.match(a.id, /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i);
        assert.equal(a.role, 'USER');
        assert.equal(a.is_active, true);
        assert.equal(a.avatar_type, 'PRESET');
        assert.equal(a.avatar_key, 'default');

        const interview = await models.Interview.create({
            title: 'Synthetic Interview', company_name: 'Synthetic Company',
            role: 'Engineer', job_type: 'oncampus(internship)',
            interview_date: '2026-01-01', description: 'Synthetic description',
            user_id: a.id, college_id: c.id,
        }, { transaction });
        assert.equal(interview.status, 'PENDING');
        assert.ok(interview.createdAt instanceof Date);
        const linked = await models.Interview.findByPk(interview.id, {
            include: ['user', 'college'], transaction,
        });
        assert.equal(linked.user.id, a.id);
        assert.equal(linked.college.id, c.id);

        const friendship = await models.Friendship.create({
            user_one: a.id, user_two: b.id, sender_id: a.id, receiver_id: b.id,
            status: 'PENDING',
        }, { transaction });
        assert.equal(friendship.status, 'PENDING');

        const conversation = await models.Conversation.create({
            user_one_id: a.id, user_two_id: b.id,
        }, { transaction });
        assert.equal(conversation.user_one_unread, 0);
        assert.equal(conversation.user_two_unread, 0);
        const message = await models.Message.create({
            conversation_id: conversation.id, sender_id: a.id,
            content: 'Synthetic message',
        }, { transaction });
        assert.equal(message.status, 'SENT');
        assert.equal((await message.getConversation({ transaction })).id, conversation.id);

        const verification = await models.EmailVerification.create({
            full_name: 'Synthetic Pending Student', email: `pending-${randomUUID()}@example.invalid`,
            password: 'synthetic-hash-only', start_date: '2024', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_name: c.name,
            avatar_key: 'default', token: `synthetic-${randomUUID()}`,
            expires_at: new Date('2030-01-01T00:00:00Z'),
        }, { transaction });
        assert.ok(verification.id);
        const reset = await models.PasswordReset.create({
            email: a.email, token: `synthetic-${randomUUID()}`,
            expires_at: new Date('2030-01-01T00:00:00Z'),
        }, { transaction });
        assert.ok(reset.id);
    });
});

test('PostgreSQL enforces unique college names', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        await assert.rejects(models.College.create({ name: c.name }, { transaction }), assertPgCode('23505'));
    });
});

test('PostgreSQL enforces unique user email', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        await assert.rejects(user(transaction, c.id, a.email), assertPgCode('23505'));
    });
});

test('PostgreSQL enforces unique friendship pairs', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        const b = await user(transaction, c.id);
        const fields = { user_one: a.id, user_two: b.id, sender_id: a.id, receiver_id: b.id, status: 'PENDING' };
        await models.Friendship.create(fields, { transaction });
        await assert.rejects(models.Friendship.create(fields, { transaction }), assertPgCode('23505'));
    });
});

test('PostgreSQL enforces unique conversation pairs', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        const b = await user(transaction, c.id);
        const fields = { user_one_id: a.id, user_two_id: b.id };
        await models.Conversation.create(fields, { transaction });
        await assert.rejects(models.Conversation.create(fields, { transaction }), assertPgCode('23505'));
    });
});

test('PostgreSQL enforces unique verification and reset tokens', async () => {
    await inRollback(async (transaction) => {
        const token = `synthetic-${randomUUID()}`;
        const fields = {
            full_name: 'Synthetic Student', email: `pending-${randomUUID()}@example.invalid`,
            password: 'synthetic-hash-only', start_date: '2024', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_name: 'Synthetic College',
            avatar_key: 'default', token, expires_at: new Date('2030-01-01T00:00:00Z'),
        };
        await models.EmailVerification.create(fields, { transaction });
        await assert.rejects(models.EmailVerification.create({ ...fields, email: `other-${randomUUID()}@example.invalid` }, { transaction }), assertPgCode('23505'));
    });
    await inRollback(async (transaction) => {
        const token = `synthetic-${randomUUID()}`;
        const fields = { email: `synthetic-${randomUUID()}@example.invalid`, token, expires_at: new Date('2030-01-01T00:00:00Z') };
        await models.PasswordReset.create(fields, { transaction });
        await assert.rejects(models.PasswordReset.create(fields, { transaction }), assertPgCode('23505'));
    });
});

test('PostgreSQL enforces unique pending-verification email', async () => {
    await inRollback(async (transaction) => {
        const fields = {
            full_name: 'Synthetic Student', email: `pending-${randomUUID()}@example.invalid`,
            password: 'synthetic-hash-only', start_date: '2024', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_name: 'Synthetic College',
            avatar_key: 'default', token: `synthetic-${randomUUID()}`,
            expires_at: new Date('2030-01-01T00:00:00Z'),
        };
        await models.EmailVerification.create(fields, { transaction });
        await assert.rejects(models.EmailVerification.create({ ...fields, token: `synthetic-${randomUUID()}` }, { transaction }), assertPgCode('23505'));
    });
});

test('PostgreSQL rejects an invalid college foreign key', async () => {
    await inRollback(async (transaction) => {
        await assert.rejects(user(transaction, randomUUID()), assertPgCode('23503'));
    });
});

test('PostgreSQL rejects a required field omitted with model validation disabled', async () => {
    await inRollback(async (transaction) => {
        await assert.rejects(models.College.create({ name: null }, { transaction, validate: false }), assertPgCode('23502'));
    });
});

test('PostgreSQL rejects an invalid interview status enum', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        await assert.rejects(models.Interview.create({
            title: 'Synthetic Interview', company_name: 'Synthetic Company',
            role: 'Engineer', job_type: 'oncampus(internship)',
            interview_date: '2026-01-01', description: 'Synthetic description',
            user_id: a.id, college_id: c.id, status: 'INVALID',
        }, { transaction, validate: false }), assertPgCode('22P02'));
    });
});

test('PostgreSQL rejects an invalid message status enum', async () => {
    await inRollback(async (transaction) => {
        const c = await college(transaction);
        const a = await user(transaction, c.id);
        const b = await user(transaction, c.id);
        const conversation = await models.Conversation.create({ user_one_id: a.id, user_two_id: b.id }, { transaction });
        await assert.rejects(models.Message.create({
            conversation_id: conversation.id, sender_id: a.id,
            content: 'Synthetic message', status: 'INVALID',
        }, { transaction, validate: false }), assertPgCode('22P02'));
    });
});
