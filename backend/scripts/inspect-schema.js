const { Sequelize, QueryTypes } = require('sequelize');
const { requireDisposableTarget, verifyConnectedTarget } = require('../migrations/runner');
const { applicationTables } = require('../migrations/0001-initial-schema');

async function main() {
    const target = requireDisposableTarget();
    const sequelize = new Sequelize(target.name, target.user, target.password, {
        host: target.host, port: target.port, dialect: 'postgres', logging: false,
    });
    try {
        const identity = await verifyConnectedTarget(sequelize, target);
        const columns = await sequelize.query(`
            SELECT c.relname AS table_name, a.attname AS column_name,
                   format_type(a.atttypid, a.atttypmod) AS data_type,
                   a.attnotnull AS not_null,
                   pg_get_expr(d.adbin, d.adrelid) AS default_expression,
                   ic.datetime_precision
              FROM pg_class c
              JOIN pg_namespace n ON n.oid = c.relnamespace
              JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
              LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
              LEFT JOIN information_schema.columns ic
                ON ic.table_schema = n.nspname AND ic.table_name = c.relname
               AND ic.column_name = a.attname
             WHERE n.nspname = current_schema() AND c.relkind IN ('r', 'p')
             ORDER BY c.relname, a.attnum
        `, { type: QueryTypes.SELECT });
        const constraints = await sequelize.query(`
            SELECT c.relname AS table_name, p.conname AS constraint_name,
                   p.contype AS kind, pg_get_constraintdef(p.oid) AS definition
              FROM pg_constraint p
              JOIN pg_class c ON c.oid = p.conrelid
              JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = current_schema()
             ORDER BY c.relname, p.conname
        `, { type: QueryTypes.SELECT });
        const indexes = await sequelize.query(`
            SELECT tablename AS table_name, indexname AS index_name, indexdef AS definition
              FROM pg_indexes WHERE schemaname = current_schema()
             ORDER BY tablename, indexname
        `, { type: QueryTypes.SELECT });
        const enums = await sequelize.query(`
            SELECT t.typname AS type_name, e.enumlabel AS value, e.enumsortorder AS position
              FROM pg_type t
              JOIN pg_namespace n ON n.oid = t.typnamespace
              JOIN pg_enum e ON e.enumtypid = t.oid
             WHERE n.nspname = current_schema()
             ORDER BY t.typname, e.enumsortorder
        `, { type: QueryTypes.SELECT });
        const tables = new Set(columns.map(({ table_name }) => table_name));
        const history = tables.has('SequelizeMeta')
            ? await sequelize.query('SELECT "name" FROM "SequelizeMeta" ORDER BY "name"', { type: QueryTypes.SELECT })
            : [];
        const rowCounts = {};
        for (const table of applicationTables) {
            if (!tables.has(table)) continue;
            const [result] = await sequelize.query(`SELECT count(*)::integer AS count FROM "${table}"`, { type: QueryTypes.SELECT });
            rowCounts[table] = result.count;
        }
        process.stdout.write(`${JSON.stringify({ identity, columns, constraints, indexes, enums, history, rowCounts }, null, 2)}\n`);
    } finally {
        await sequelize.close();
    }
}

main().catch(() => {
    process.stderr.write('Catalog inspection failed; verify the approved target and inspect local diagnostics without exposing credentials.\n');
    process.exitCode = 1;
});
