// Explicit, offline AISHE-derived import. Never called by application startup.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { Sequelize, QueryTypes } = require('sequelize');
const { requireDisposableTarget, verifyConnectedTarget } = require('../migrations/runner');
const normal = require('./adopt-normal-database');

const SOURCE = 'arpitagarwala/indian-institutions-data@1157a585fd330afd71406dfb39d6f532589b9d2a';
const SHA256 = '44add0855041c07ac0d42ba6c9b56b10de8fa53593f361eb7c033eac5cc3bb1e';
const FIELDS = ['name', 'state_name', 'district_name', 'institution_category', 'directory_source', 'source_survey_year'];
// Source includes 113 rows with Windows-1252 control bytes rendered as Unicode C1 controls.
// Decode those five known source artifacts before writing to the local Windows database.
const C1 = { '\u0080': '€', '\u0091': '‘', '\u0092': '’', '\u0096': '–', '\u0099': '™' };
function sourceText(value) {
    return [...value].map((character) => C1[character] || character).join('').trim();
}

function parseFile(file) {
    const raw = fs.readFileSync(file);
    if (crypto.createHash('sha256').update(raw).digest('hex') !== SHA256)
        throw new Error('Directory file SHA-256 does not match the reviewed source');
    const data = JSON.parse(raw);
    if (!Array.isArray(data) || data.length !== 72703) throw new Error('Unexpected source record count');
    const chosen = data.filter((entry) => ['colleges', 'universities'].includes(entry.institutionCategory));
    if (chosen.length !== 54766) throw new Error('Unexpected eligible record count');
    const seen = new Set();
    return chosen.map((entry) => {
        const code = entry.aisheCode;
        const values = [entry.name, entry.stateName, entry.districtName];
        if (typeof code !== 'string' || !/^[CU]-\d+$/.test(code) || seen.has(code) ||
            values.some((value) => typeof value !== 'string' || !value.trim() || value.length > 1000))
            throw new Error('Malformed or duplicate source institution record');
        seen.add(code);
        return { aishe_code: code, name: sourceText(entry.name), state_name: sourceText(entry.stateName),
            district_name: sourceText(entry.districtName), institution_category: entry.institutionCategory,
            directory_source: SOURCE, source_survey_year: 2020 };
    });
}

async function importRows(sequelize, rows, dryRun, mapping = null) {
    const existing = await sequelize.query(`SELECT id, name, aishe_code, state_name, district_name,
        institution_category, directory_source, source_survey_year FROM colleges`, { type: QueryTypes.SELECT });
    const byCode = new Map(existing.filter((row) => row.aishe_code).map((row) => [row.aishe_code, row]));
    const legacyByName = new Map();
    for (const row of existing.filter((item) => !item.aishe_code)) {
        const key = row.name.toLocaleLowerCase('en-IN');
        legacyByName.set(key, [...(legacyByName.get(key) || []), row]);
    }
    const inserts = [], updates = [], conflicts = [];
    let mapped = null;
    if (mapping) {
        const source = rows.find((row) => row.aishe_code === mapping.code);
        const legacy = existing.find((row) => row.id === mapping.id);
        if (!source || !legacy || legacy.aishe_code || legacy.name !== source.name ||
            byCode.has(mapping.code) || (legacyByName.get(source.name.toLocaleLowerCase('en-IN')) || []).length !== 1)
            throw new Error('Reviewed legacy mapping does not match a unique unlinked record');
        mapped = { id: mapping.id, aishe_code: mapping.code, name: source.name };
    }
    let skipped = 0;
    for (const row of rows) {
        const match = byCode.get(row.aishe_code);
        if (mapped?.aishe_code === row.aishe_code) continue;
        if (match) {
            if (FIELDS.some((field) => match[field] !== row[field])) updates.push({ id: match.id, row });
            else skipped += 1;
        } else if (legacyByName.has(row.name.toLocaleLowerCase('en-IN'))) {
            conflicts.push({ aishe_code: row.aishe_code, name: row.name,
                legacy_ids: legacyByName.get(row.name.toLocaleLowerCase('en-IN')).map((item) => item.id) });
        } else inserts.push(row);
    }
    if (!dryRun) {
        if (mapped) {
            const source = rows.find((row) => row.aishe_code === mapped.aishe_code);
            const [, metadata] = await sequelize.query(`UPDATE colleges SET aishe_code=$1, state_name=$2,
                district_name=$3, institution_category=$4, directory_source=$5,
                source_survey_year=$6, updated_at=NOW()
                WHERE id=$7 AND name=$8 AND aishe_code IS NULL`, {
                bind: [source.aishe_code, source.state_name, source.district_name,
                    source.institution_category, source.directory_source, source.source_survey_year,
                    mapped.id, mapped.name],
            });
            if (metadata?.rowCount !== 1) throw new Error('Legacy mapping update was not applied exactly once');
        }
        for (let offset = 0; offset < inserts.length; offset += 500) {
            const batch = inserts.slice(offset, offset + 500);
            await sequelize.transaction(async (transaction) => {
                const values = batch.map(() => `(gen_random_uuid(), ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`).join(',');
                const replacements = batch.flatMap((row) => [row.name, row.aishe_code, row.state_name,
                    row.district_name, row.institution_category, row.directory_source, row.source_survey_year]);
                await sequelize.query(`INSERT INTO colleges (id, name, aishe_code, state_name, district_name,
                    institution_category, directory_source, source_survey_year, created_at, updated_at)
                    VALUES ${values} ON CONFLICT (aishe_code) DO NOTHING`, { replacements, transaction });
            });
        }
        for (const { id, row } of updates) await sequelize.query(`UPDATE colleges SET name=$1, state_name=$2,
            district_name=$3, institution_category=$4, directory_source=$5, source_survey_year=$6,
            updated_at=NOW() WHERE id=$7 AND aishe_code=$8`, { bind: [...FIELDS.map((field) => row[field]), id, row.aishe_code] });
    }
    return { sourceRows: rows.length, imported: inserts.length, updated: updates.length,
        mapped: mapped ? 1 : 0, skipped,
        conflicting: conflicts.length, conflicts: conflicts.slice(0, 25), dryRun };
}

async function main(args = process.argv.slice(2), environment = process.env) {
    const [mode, file, operation] = args;
    if (!['disposable', 'normal'].includes(mode) || !file || !['--dry-run', '--apply'].includes(operation))
        throw new Error('Use disposable|normal <pinned-source.json> --dry-run|--apply');
    const rows = parseFile(file);
    const target = mode === 'normal' ? normal.requireTarget(environment) : requireDisposableTarget(environment);
    if (mode === 'normal' && operation === '--apply' &&
        environment.NORMAL_DB_DIRECTORY_IMPORT_CONFIRM !== 'I_AUTHORIZE_INTERVIEW_APP_COLLEGE_IMPORT')
        throw new Error('Explicit normal college import confirmation is required');
    let mapping = null;
    if (environment.COLLEGE_LEGACY_MAP) {
        if (mode !== 'normal') throw new Error('Legacy mapping is available only for the normal target');
        const [code, id, extra] = environment.COLLEGE_LEGACY_MAP.split(':');
        if (extra || !/^[CU]-\d+$/.test(code) ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
            throw new Error('Invalid legacy mapping format');
        if (operation === '--apply' && environment.NORMAL_DB_DIRECTORY_LEGACY_MAP_CONFIRM !==
            'I_AUTHORIZE_REVIEWED_COLLEGE_ID_MAPPING')
            throw new Error('Explicit reviewed legacy mapping confirmation is required');
        mapping = { code, id };
    }
    const sequelize = new Sequelize(target.name, target.user, target.password, {
        dialect: 'postgres', host: target.host, port: target.port, logging: false,
        dialectOptions: { options: '-c client_encoding=UTF8' },
    });
    try {
        if (mode === 'normal') await normal.verifyIdentity(sequelize);
        else await verifyConnectedTarget(sequelize, target);
        const history = await sequelize.query('SELECT name FROM "SequelizeMeta" ORDER BY name', { type: QueryTypes.SELECT });
        if (!history.some((row) => row.name === '0004-college-directory.js'))
            throw new Error('College directory migration is not recorded on this target');
        return await importRows(sequelize, rows, operation === '--dry-run', mapping);
    } finally { await sequelize.close(); }
}

if (require.main === module) main().then((result) => process.stdout.write(`${JSON.stringify(result)}\n`))
    .catch((error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });

module.exports = { parseFile, importRows, main };
