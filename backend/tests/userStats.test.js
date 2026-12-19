const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

let isolated;
let server;
let baseUrl;

before(async () => {
    isolated = loadIsolatedApp();
    server = await new Promise((resolve, reject) => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
        listener.once('error', reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
    isolated?.cleanup();
});

async function request(cookie) {
    const response = await fetch(`${baseUrl}/api/user/me/stats`, {
        headers: cookie ? { cookie } : {},
    });
    return { status: response.status, body: await response.json() };
}

function authCookie(id = 'viewer') {
    const token = jwt.sign({ id }, isolated.env.JWT_SECRET);
    return `access_token=${token}`;
}

async function withModels({ user = { id: 'viewer', is_active: true, role: 'USER', college_id: 'college' }, count }, action) {
    const { User, Interview } = isolated.models;
    const originalUser = User.findByPk;
    const originalCount = Interview.count;
    User.findByPk = async (id) => id === 'viewer' ? user : null;
    Interview.count = count;
    try {
        await action();
    } finally {
        User.findByPk = originalUser;
        Interview.count = originalCount;
    }
}

test('USR-TEST-01 empty statistics have the existing four numeric zero fields', async () => {
    const conditions = [];
    await withModels({ count: async ({ where }) => { conditions.push({ ...where }); return 0; } }, async () => {
        const result = await request(authCookie());
        assert.equal(result.status, 200);
        assert.deepEqual(result.body, {
            success: true, message: 'User Stats Fetched',
            data: { total: 0, approved: 0, pending: 0, rejected: 0 },
        });
    });
    assert.deepEqual(conditions, [
        { user_id: 'viewer' },
        { user_id: 'viewer', status: 'APPROVED' },
        { user_id: 'viewer', status: 'PENDING' },
        { user_id: 'viewer', status: 'REJECTED' },
    ]);
});

test('USR-TEST-02/03 populated counts exclude another user and preserve status filters', async () => {
    const records = [
        { user_id: 'viewer', status: 'APPROVED' },
        { user_id: 'viewer', status: 'PENDING' },
        { user_id: 'viewer', status: 'REJECTED' },
        { user_id: 'other', status: 'APPROVED' },
        { user_id: 'other', status: 'PENDING' },
    ];
    await withModels({
        count: async ({ where }) => records.filter((record) =>
            record.user_id === where.user_id && (!where.status || record.status === where.status)).length,
    }, async () => {
        const result = await request(authCookie());
        assert.equal(result.status, 200);
        assert.deepEqual(result.body.data, { total: 3, approved: 1, pending: 1, rejected: 1 });
        assert.deepEqual(Object.keys(result.body.data), ['total', 'approved', 'pending', 'rejected']);
        assert.ok(Object.values(result.body.data).every(Number.isInteger));
    });
});

test('USR-TEST-04 missing authentication is rejected', async () => {
    const result = await request();
    assert.equal(result.status, 401);
    assert.equal(result.body.errorCode, 'NO_ACCESS_TOKEN');
});

test('USR-TEST-05 invalid authentication is rejected', async () => {
    const result = await request('access_token=invalid');
    assert.equal(result.status, 401);
    assert.equal(result.body.errorCode, 'INVALID_TOKEN');
});

test('USR-TEST-07 model-query errors use the existing sanitized error response', async () => {
    await withModels({ count: async () => { throw new Error('SYNTHETIC_INTERNAL_DETAIL'); } }, async () => {
        const result = await request(authCookie());
        assert.equal(result.status, 500);
        assert.equal(result.body.message, 'Internal Server Error');
        assert.ok(!JSON.stringify(result.body).includes('SYNTHETIC_INTERNAL_DETAIL'));
    });
});
