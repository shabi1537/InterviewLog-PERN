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

async function request(path, options) {
    const response = await fetch(`${baseUrl}${path}`, options);
    const text = await response.text();
    const body = response.headers.get('content-type')?.includes('application/json')
        ? JSON.parse(text)
        : text;
    return { status: response.status, body };
}

test('TEST-API-01 /auth/me rejects an unauthenticated request', async () => {
    const result = await request('/api/auth/me');
    assert.equal(result.status, 401);
    assert.equal(result.body.errorCode, 'NO_ACCESS_TOKEN');
});

test('TEST-API-02 an ordinary protected route rejects an unauthenticated request', async () => {
    const result = await request('/api/user/me');
    assert.equal(result.status, 401);
    assert.equal(result.body.success, false);
});

test('TEST-API-03 an admin route rejects an unauthenticated request', async () => {
    const result = await request('/api/admin/interviews/pending');
    assert.equal(result.status, 401);
});

test('TEST-API-04 invalid login is rejected by Joi before database access', async () => {
    const result = await request('/api/auth/login', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({}),
    });
    assert.equal(result.status, 400);
    assert.equal(result.body.message, 'Validation failed');
    assert.equal(isolated.calls.query, 0);
});

test('TEST-API-05 an unknown API route returns HTTP 404', async () => {
    const result = await request('/api/no-such-route');
    assert.equal(result.status, 404);
});

test('TEST-API-06 synthetic authenticated profile responses exclude secrets', async () => {
    const { User, Friendship } = isolated.models;
    const original = { findByPk: User.findByPk, findOne: User.findOne, friendshipFindOne: Friendship.findOne };
    const stored = {
        id: 'viewer', full_name: 'Synthetic User', email: 'user@example.invalid',
        role: 'USER', college_id: 'college', is_active: true, branch: 'CSE',
        stream: 'Engineering', start_date: '2022', end_date: '2026',
        avatar_type: 'PRESET', avatar_key: 'default',
        password: 'TEST_PASSWORD_HASH', refresh_token: 'TEST_REFRESH_TOKEN',
    };
    const model = {
        ...stored,
        get() { return { ...stored }; },
        async update(fields) { Object.assign(stored, fields); Object.assign(this, fields); },
    };
    User.findByPk = async () => model;
    User.findOne = async (options) => {
        assert.deepEqual(options.attributes, [
            'id', 'full_name', 'branch', 'stream', 'start_date', 'end_date', 'avatar_key',
        ]);
        return Object.fromEntries(options.attributes.map((key) => [key, stored[key]]));
    };
    Friendship.findOne = async () => null;

    try {
        const accessToken = jwt.sign({ id: 'viewer' }, isolated.env.JWT_SECRET);
        const headers = { cookie: `access_token=${accessToken}` };
        const detail = await request('/api/college-people/other', { headers });
        assert.equal(detail.status, 200);
        assert.equal(detail.body.data.user.full_name, 'Synthetic User');
        assert.equal(detail.body.data.connectionStatus, 'NONE');
        assert.ok(!('password' in detail.body.data.user));
        assert.ok(!('refresh_token' in detail.body.data.user));

        const update = await request('/api/user/me', {
            method: 'PATCH',
            headers: { ...headers, 'content-type': 'application/json' },
            body: JSON.stringify({ full_name: 'Updated Synthetic User' }),
        });
        assert.equal(update.status, 200);
        assert.equal(update.body.data.full_name, 'Updated Synthetic User');
        assert.ok(!('password' in update.body.data));
        assert.ok(!('refresh_token' in update.body.data));
        assert.equal(isolated.calls.query, 0);
    } finally {
        User.findByPk = original.findByPk;
        User.findOne = original.findOne;
        Friendship.findOne = original.friendshipFindOne;
    }
});

test('test import and HTTP requests never authenticate, sync, query, or contact SMTP', () => {
    assert.deepEqual(isolated.calls, {
        authenticate: 0, query: 0, sync: 0, smtpVerify: 0, smtpSend: 0,
    });
});
