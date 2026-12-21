const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

const ids = [
    '00000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000001',
];
const sameTime = new Date('2026-02-03T10:22:11.123Z');
const rows = ['PENDING', 'APPROVED', 'REJECTED'].flatMap(status => ids.map((id, index) => ({
    id, status, createdAt: sameTime,
    exactTime: `2026-02-03T10:22:11.${index === 3 ? '123455' : '123456'}Z`,
    get(field) { return field === 'cursor_created_at' ? this.exactTime : this[field]; },
    set() {},
})));
let isolated;
let server;
let base;
let originalFindAll;
let originalFindByPk;
const queries = [];

before(async () => {
    isolated = loadIsolatedApp();
    const { Interview, User } = isolated.models;
    originalFindAll = Interview.findAll;
    originalFindByPk = User.findByPk;
    User.findByPk = async id => ({ id, role: id === 'admin' ? 'ADMIN' : 'USER', is_active: true });
    Interview.findAll = async options => {
        queries.push(options);
        const condition = options.where[Op.or];
        const matches = rows.filter(row => row.status === options.where.status && (!condition ||
            row.exactTime < condition[0].created_at[Op.lt] ||
            (row.exactTime === condition[1].created_at && row.id < condition[1].id[Op.lt])));
        return matches.sort((a, b) => b.exactTime.localeCompare(a.exactTime) || b.id.localeCompare(a.id))
            .slice(0, options.limit);
    };
    server = await new Promise(resolve => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api/admin/interviews`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    }
    isolated.models.Interview.findAll = originalFindAll;
    isolated.models.User.findByPk = originalFindByPk;
    isolated.cleanup();
});

const request = async (status, cursor, role = 'admin') => {
    const url = `${base}/${status.toLowerCase()}?limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const response = await fetch(url, { headers: { Cookie:
        `access_token=${jwt.sign({ id: role }, isolated.env.JWT_SECRET)}` } });
    return { status: response.status, body: await response.json() };
};

test('each moderation list pages through equal and submillisecond timestamps without skipping or duplicating IDs', async () => {
    for (const status of ['PENDING', 'APPROVED', 'REJECTED']) {
        const seen = [];
        let cursor;
        do {
            const response = await request(status, cursor);
            assert.equal(response.status, 200);
            seen.push(...response.body.data.experiences.map(row => row.id));
            cursor = response.body.data.pagination.nextCursor;
        } while (cursor);
        assert.deepEqual(seen, ids);
    }
    assert.deepEqual(queries[0].order, [['created_at', 'DESC'], ['id', 'DESC']]);
    assert.ok(queries[1].where[Op.or]);
    assert.equal(queries[1].where[Op.or][0].created_at[Op.lt], '2026-02-03T10:22:11.123456Z');
});

test('malformed moderation cursor is rejected before the interview query', async () => {
    const count = queries.length;
    for (const cursor of ['malformed', Buffer.from(JSON.stringify({ createdAt: sameTime.toISOString() })).toString('base64url')]) {
        assert.equal((await request('PENDING', cursor)).status, 400);
    }
    assert.equal(queries.length, count);
    assert.equal((await request('PENDING', undefined, 'ordinary')).status, 403);
});
