const { test } = require('node:test');
const assert = require('node:assert/strict');
const { importRows } = require('../scripts/import-colleges');

const source = { aishe_code: 'C-32870', name: 'Maharaja Agrasen Institute of Technology',
    state_name: 'Delhi', district_name: 'West', institution_category: 'colleges',
    directory_source: 'synthetic-source', source_survey_year: 2020 };
const id = '5c5c38a5-5b81-48e2-9a1b-173169627e8e';

test('reviewed legacy mapping preserves the existing college ID and rejects ambiguity', async () => {
    const sequelize = { query: async () => [{ id, name: source.name, aishe_code: null }] };
    const result = await importRows(sequelize, [source], true, { code: source.aishe_code, id });
    assert.equal(result.mapped, 1);
    assert.equal(result.imported, 0);
    await assert.rejects(importRows(sequelize, [source], true,
        { code: 'C-99999', id }), /does not match/);
    sequelize.query = async () => [{ id, name: source.name, aishe_code: null },
        { id: '11111111-1111-4111-8111-111111111111', name: source.name, aishe_code: null }];
    await assert.rejects(importRows(sequelize, [source], true,
        { code: source.aishe_code, id }), /does not match/);
});

test('unapproved name collisions are reported rather than merged', async () => {
    const sequelize = { query: async () => [{ id, name: source.name, aishe_code: null }] };
    const result = await importRows(sequelize, [source], true);
    assert.equal(result.conflicting, 1);
    assert.equal(result.imported, 0);
});
