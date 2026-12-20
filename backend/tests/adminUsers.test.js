const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

let isolated;
let server;
let base;
let originalFindByPk;
let originalFindAll;
const records = [
    { id: '00000000-0000-4000-8000-000000000003', full_name: 'Third User', email: 'third@example.invalid', role: 'USER', is_active: true, college_id: 'college', createdAt: new Date('2026-02-03'), password: 'PRIVATE_HASH', refresh_token: 'PRIVATE_REFRESH' },
    { id: '00000000-0000-4000-8000-000000000002', full_name: 'Second User', email: 'second@example.invalid', role: 'USER', is_active: true, college_id: 'college', createdAt: new Date('2026-02-02'), password: 'PRIVATE_HASH', refresh_token: 'PRIVATE_REFRESH' },
    { id: '00000000-0000-4000-8000-000000000001', full_name: 'First User', email: 'first@example.invalid', role: 'USER', is_active: true, college_id: 'college', createdAt: new Date('2026-02-01'), password: 'PRIVATE_HASH', refresh_token: 'PRIVATE_REFRESH' },
];
const queries = [];

before(async () => {
    isolated = loadIsolatedApp();
    const { User } = isolated.models;
    originalFindByPk = User.findByPk;
    originalFindAll = User.findAll;
    User.findByPk = async (id) => ({ id, role: id === 'admin' ? 'ADMIN' : 'USER', is_active: true });
    User.findAll = async (options) => {
        queries.push(options);
        return (Reflect.ownKeys(options.where).length ? records.slice(1) : records).slice(0, options.limit);
    };
    server = await new Promise((resolve) => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api/admin/users`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
    isolated.models.User.findByPk = originalFindByPk;
    isolated.models.User.findAll = originalFindAll;
    isolated.cleanup();
});

function cookie(id) {
    return `access_token=${jwt.sign({ id }, isolated.env.JWT_SECRET)}`;
}

async function request(path = '', id) {
    const response = await fetch(`${base}${path}`, { headers: id ? { Cookie: cookie(id) } : {} });
    return { status: response.status, body: await response.json() };
}

test('admin user listing enforces roles, limits rows and removes secret fields', async () => {
    assert.equal((await request()).status, 401);
    assert.equal((await request('', 'ordinary')).status, 403);
    const first = await request('?limit=1', 'admin');
    assert.equal(first.status, 200);
    assert.equal(first.body.data.users.length, 1);
    assert.equal(first.body.data.users[0].email, 'third@example.invalid');
    assert.equal(first.body.data.pagination.hasNextPage, true);
    assert.ok(first.body.data.pagination.nextCursor);
    assert.ok(!JSON.stringify(first.body).includes('PRIVATE_HASH'));
    assert.ok(!JSON.stringify(first.body).includes('PRIVATE_REFRESH'));
    assert.deepEqual(queries[0].attributes, ['id', 'full_name', 'email', 'role', 'is_active', 'college_id', 'createdAt']);
    assert.equal(queries[0].limit, 2);
    const next = await request(`?limit=1&cursor=${encodeURIComponent(first.body.data.pagination.nextCursor)}`, 'admin');
    assert.equal(next.status, 200);
    assert.equal(next.body.data.users[0].email, 'second@example.invalid');
    assert.equal(Reflect.ownKeys(queries[1].where).length, 1);
});

test('invalid user-list query is rejected before model access', async () => {
    const count = queries.length;
    for (const query of ['?limit=0', '?limit=51', '?limit=abc', '?search=x', '?cursor=', '?cursor=malformed']) {
        assert.equal((await request(query, 'admin')).status, 400);
    }
    assert.equal(queries.length, count);
});
