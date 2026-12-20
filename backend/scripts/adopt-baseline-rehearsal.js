// DB-02A only: acknowledge a verified 0001 schema on the approved restored copy.
// The normal application database is deliberately not an accepted target.
const assert = require('node:assert/strict');
const { Sequelize, DataTypes, QueryTypes, Transaction } = require('sequelize');
const { schema, applicationTables } = require('../migrations/0001-initial-schema');
const { requireDisposableTarget, verifyConnectedTarget } = require('../migrations/runner');

const BASELINE = '0001-initial-schema.js';
const TARGET = {
    host: '127.0.0.1', port: 55432,
    name: 'interviewlog_adoption_rehearsal', user: 'interviewlog_test_user',
};

function expectedType(table, name, definition) {
    switch (definition.type.toString()) {
        case 'UUID': return 'uuid';
        case 'TEXT': return 'text';
        case 'STRING': return 'character varying(255)';
        case 'DATE':
        case 'DATETIME': return 'timestamp with time zone';
        case 'DATEONLY': return 'date';
        case 'INTEGER': return 'integer';
        case 'BOOLEAN': return 'boolean';
        case 'ENUM': return `enum_${table}_${name}`;
        default: throw new Error(`Baseline incompatible: unknown declared type ${table}.${name}`);
    }
}

function expectedDefault(table, name, definition) {
    const value = definition.defaultValue;
    if (value === undefined) return null;
    if (value && typeof value === 'object' && typeof value.val === 'string') return value.val;
    if (typeof value === 'string') {
        const cast = definition.type.toString() === 'ENUM'
            ? `enum_${table}_${name}` : 'character varying';
        return `'${value.replaceAll("'", "''")}'::${cast}`;
    }
    return String(value);
}

function expectedConstraints() {
    const expected = new Set();
    for (const { table, columns } of schema) {
        for (const [name, definition] of Object.entries(columns)) {
            if (definition.primaryKey || definition.allowNull === false) {
                expected.add(`${table}|n|NOT NULL ${name}`);
            }
            if (definition.primaryKey) expected.add(`${table}|p|PRIMARY KEY (${name})`);
            if (definition.unique && !definition.primaryKey) expected.add(`${table}|u|UNIQUE (${name})`);
            if (definition.references) {
                const ref = definition.references;
                const update = definition.onUpdate || 'NO ACTION';
                const deletion = definition.onDelete || 'NO ACTION';
                const action = `${update === 'NO ACTION' ? '' : ` ON UPDATE ${update}`}` +
                    `${deletion === 'NO ACTION' ? '' : ` ON DELETE ${deletion}`}`;
                expected.add(`${table}|f|FOREIGN KEY (${name}) REFERENCES ${ref.model}(${ref.key})${action}`);
            }
        }
    }
    return expected;
}

async function inspectBaseline(sequelize, transaction) {
    const query = (sql) => sequelize.query(sql, { type: QueryTypes.SELECT, transaction });
    const tables = await query(`SELECT c.relname AS name FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = current_schema() AND c.relkind IN ('r','p')`);
    const names = tables.map(({ name }) => name).sort();
    const baselineNames = [...applicationTables].sort();
    const hasHistory = names.includes('SequelizeMeta');
    assert.deepEqual(names, [...baselineNames, ...(hasHistory ? ['SequelizeMeta'] : [])].sort(),
        'Baseline incompatible: application tables or history table differ');

    const columns = await query(`SELECT c.relname AS table_name, a.attname AS name,
        format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS not_null,
        pg_get_expr(d.adbin,d.adrelid) AS default_expression
        FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
        LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
        WHERE n.nspname=current_schema() AND c.relkind IN ('r','p')`);
    const actualColumns = new Map(columns.map((row) => [`${row.table_name}.${row.name}`, row]));
    const expectedColumnNames = schema.flatMap(({ table, columns: fields }) =>
        Object.keys(fields).map((name) => `${table}.${name}`));
    assert.deepEqual([...actualColumns.keys()].filter((name) => !name.startsWith('SequelizeMeta.')).sort(),
        expectedColumnNames.sort(), 'Baseline incompatible: columns differ');
    for (const { table, columns: fields } of schema) {
        for (const [name, definition] of Object.entries(fields)) {
            const actual = actualColumns.get(`${table}.${name}`);
            assert.equal(actual.type, expectedType(table, name, definition),
                `Baseline incompatible: ${table}.${name} type`);
            assert.equal(actual.not_null, Boolean(definition.primaryKey || definition.allowNull === false),
                `Baseline incompatible: ${table}.${name} nullability`);
            assert.equal(actual.default_expression, expectedDefault(table, name, definition),
                `Baseline incompatible: ${table}.${name} default`);
        }
    }
    if (hasHistory) {
        const historyFields = columns.filter((row) => row.table_name === 'SequelizeMeta');
        assert.equal(historyFields.length, 1, 'Baseline incompatible: history columns differ');
        assert.equal(historyFields[0].name, 'name', 'Baseline incompatible: history column differs');
        assert.equal(historyFields[0].type, 'character varying(255)', 'Baseline incompatible: history type differs');
        assert.equal(historyFields[0].not_null, true, 'Baseline incompatible: history nullability differs');
    }

    const constraints = await query(`SELECT c.relname AS table_name, p.contype::text AS kind,
        p.conname AS name, pg_get_constraintdef(p.oid) AS definition
        FROM pg_constraint p JOIN pg_class c ON c.oid=p.conrelid
        JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=current_schema()`);
    const expected = expectedConstraints();
    const redundant = new Map();
    for (const item of constraints.filter((row) => row.table_name !== 'SequelizeMeta')) {
        const key = `${item.table_name}|${item.kind}|${item.definition}`;
        assert.ok(expected.has(key), `Baseline incompatible: unexpected constraint ${item.table_name}.${item.name}`);
        redundant.set(key, (redundant.get(key) || 0) + 1);
    }
    for (const key of expected) {
        assert.ok(redundant.has(key), `Baseline incompatible: missing constraint ${key}`);
        if (!key.includes('|u|')) assert.equal(redundant.get(key), 1,
            `Baseline incompatible: repeated non-unique constraint ${key}`);
    }
    if (hasHistory) {
        assert.deepEqual(constraints.filter((row) => row.table_name === 'SequelizeMeta')
            .map((row) => `${row.kind}|${row.definition}`).sort(),
            ['n|NOT NULL name', 'p|PRIMARY KEY (name)'],
            'Baseline incompatible: history key differs');
    }

    const indexes = await query(`SELECT tablename AS table_name, indexname AS name, indexdef AS definition
        FROM pg_indexes WHERE schemaname=current_schema()`);
    const constraintNames = new Set(constraints.map((row) => row.name));
    const explicit = indexes.filter((row) => !constraintNames.has(row.name));
    const expectedIndexes = schema.flatMap(({ table, indexes: declared = [] }) => declared.map(({ name, fields, unique }) =>
        `${table}|${name}|CREATE ${unique ? 'UNIQUE ' : ''}INDEX ${name} ON public.${table} USING btree (${fields.join(', ')})`)).sort();
    assert.deepEqual(explicit.map((row) => `${row.table_name}|${row.name}|${row.definition}`).sort(),
        expectedIndexes, 'Baseline incompatible: explicit indexes differ');

    const enums = await query(`SELECT t.typname AS name, e.enumlabel AS value FROM pg_type t
        JOIN pg_namespace n ON n.oid=t.typnamespace JOIN pg_enum e ON e.enumtypid=t.oid
        WHERE n.nspname=current_schema() ORDER BY t.typname,e.enumsortorder`);
    const expectedEnums = schema.flatMap(({ table, columns: fields }) => Object.entries(fields)
        .filter(([, definition]) => definition.type.toString() === 'ENUM')
        .flatMap(([name, definition]) => definition.type.values.map((value) => `enum_${table}_${name}|${value}`))).sort();
    assert.deepEqual(enums.map((row) => `${row.name}|${row.value}`).sort(), expectedEnums,
        'Baseline incompatible: enum values differ');

    if (hasHistory) {
        const history = await query('SELECT "name" FROM "SequelizeMeta" ORDER BY "name"');
        assert.deepEqual(history.map((row) => row.name), [BASELINE],
            'Baseline incompatible: unexpected migration history');
    }
    return { hasHistory, redundantUniqueConstraints: [...redundant.entries()]
        .filter(([key, count]) => key.includes('|u|') && count > 1)
        .reduce((total, [, count]) => total + count - 1, 0) };
}

async function main() {
    const command = process.argv[2];
    if (!['inspect', 'adopt'].includes(command)) throw new Error('Use inspect or adopt');
    const target = requireDisposableTarget();
    if (Object.entries(TARGET).some(([key, value]) => target[key] !== value)) {
        throw new Error('Baseline adoption is restricted to the approved restored target');
    }
    if (command === 'adopt' && process.env.MIGRATION_ADOPTION_CONFIRM !== 'I_AUTHORIZE_BASELINE_ADOPTION') {
        throw new Error('Explicit baseline adoption confirmation is required');
    }
    const sequelize = new Sequelize(target.name, target.user, target.password, {
        host: target.host, port: target.port, dialect: 'postgres', logging: false,
    });
    try {
        await verifyConnectedTarget(sequelize, target);
        if (command === 'inspect') {
            const result = await sequelize.transaction({ readOnly: true }, (transaction) =>
                inspectBaseline(sequelize, transaction));
            process.stdout.write(`Baseline compatible; redundant unique constraints: ${result.redundantUniqueConstraints}; history: ${result.hasHistory ? 'recorded' : 'absent'}\n`);
            return;
        }
        const result = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE }, async (transaction) => {
            await sequelize.query('SELECT pg_advisory_xact_lock(2102, 1)', { transaction });
            const state = await inspectBaseline(sequelize, transaction);
            if (state.hasHistory) return state;
            await sequelize.getQueryInterface().createTable('SequelizeMeta', {
                name: { type: DataTypes.STRING(255), allowNull: false, unique: true, primaryKey: true },
            }, { transaction });
            await sequelize.query('INSERT INTO "SequelizeMeta" ("name") VALUES ($1)', {
                bind: [BASELINE], transaction,
            });
            return state;
        });
        process.stdout.write(result.hasHistory ? 'Baseline was already recorded; no change\n' :
            'Baseline history recorded once on the approved restored target\n');
    } finally {
        await sequelize.close();
    }
}

if (require.main === module) main().catch((error) => {
    const safe = error.message.startsWith('Baseline incompatible:') ||
        error.message.startsWith('Baseline adoption is restricted') ||
        error.message.startsWith('Explicit baseline adoption confirmation') ||
        error.message.startsWith('Migration target') || error.message === 'Use inspect or adopt';
    process.stderr.write(`${safe ? error.message : 'Baseline adoption failed; inspect the approved restored target without changing it'}\n`);
    process.exitCode = 1;
});

module.exports = { inspectBaseline, BASELINE };
