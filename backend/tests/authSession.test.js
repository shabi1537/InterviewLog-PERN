const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

let isolated;
let server;
let baseUrl;
let user;
let original;

before(async () => {
    isolated = loadIsolatedApp();
    const { User } = isolated.models;
    original = { findOne: User.findOne, findByPk: User.findByPk, update: User.update };
    user = {
        id: '00000000-0000-4000-8000-000000000010', email: 'session@example.invalid',
        role: 'USER', is_active: true, password: await require('bcryptjs').hash('synthetic-password', 4),
        refresh_token: null,
        async save() { return this; },
    };
    User.findOne = async ({ where }) => {
        if (where.email) return where.email === user.email ? user : null;
        return where.id === user.id && where.refresh_token === user.refresh_token &&
            where.is_active === user.is_active && user.refresh_token ? user : null;
    };
    User.findByPk = async (id) => id === user.id ? user : null;
    User.update = async (changes, { where }) => {
        if (where.refresh_token !== user.refresh_token || !user.refresh_token) return [0];
        if (where.id && where.id !== user.id) return [0];
        user.refresh_token = changes.refresh_token;
        return [1];
    };
    server = await new Promise((resolve) => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
    if (original) Object.assign(isolated.models.User, original);
    isolated?.cleanup();
});

async function request(path, cookies, body) {
    const response = await fetch(`${baseUrl}/api/auth/${path}`, {
        method: path === 'me' ? 'GET' : 'POST',
        headers: { ...(cookies && { Cookie: cookies }), ...(body && { 'Content-Type': 'application/json' }) },
        ...(body && { body: JSON.stringify(body) }),
    });
    return { response, data: await response.json() };
}

function cookieValue(response, name) {
    const entry = response.headers.getSetCookie().find((value) => value.startsWith(`${name}=`));
    return entry?.split(';')[0];
}

test('login, reload, expiry, rotation, invalid refresh and logout lifecycle', async () => {
    let result = await request('login', null, { email: user.email, password: 'synthetic-password' });
    assert.equal(result.response.status, 200);
    assert.equal(result.data.data.role, 'USER');
    assert.ok(!JSON.stringify(result.data).includes('refresh_token'));
    const firstAccess = cookieValue(result.response, 'access_token');
    const firstRefresh = cookieValue(result.response, 'refresh_token');
    assert.ok(firstAccess && firstRefresh);
    assert.match(result.response.headers.getSetCookie().join(' '), /HttpOnly/);
    assert.match(result.response.headers.getSetCookie().join(' '), /SameSite=Strict/);

    result = await request('me', `${firstAccess}; ${firstRefresh}`);
    assert.equal(result.response.status, 200);
    assert.equal(result.data.data.email, user.email);

    const expired = jwt.sign({ id: user.id }, isolated.env.JWT_SECRET, { expiresIn: -1 });
    result = await request('me', `access_token=${expired}; ${firstRefresh}`);
    assert.equal(result.response.status, 401);
    assert.equal(result.data.errorCode, 'TOKEN_EXPIRED');
    result = await request('refresh', `access_token=${expired}; ${firstRefresh}`);
    assert.equal(result.response.status, 200);
    const secondAccess = cookieValue(result.response, 'access_token');
    const secondRefresh = cookieValue(result.response, 'refresh_token');
    assert.notEqual(secondRefresh, firstRefresh);
    result = await request('me', `${secondAccess}; ${secondRefresh}`);
    assert.equal(result.response.status, 200);

    result = await request('refresh', firstRefresh);
    assert.equal(result.response.status, 401);
    assert.equal(result.data.errorCode, 'INVALID_REFRESH_TOKEN');
    result = await request('logout', `access_token=${expired}; ${secondRefresh}`);
    assert.equal(result.response.status, 200);
    assert.equal(user.refresh_token, null);
    assert.ok(result.response.headers.getSetCookie().some((value) => value.startsWith('access_token=;')));
    result = await request('refresh', secondRefresh);
    assert.equal(result.response.status, 401);
});

test('invalid and inactive refresh credentials cannot restore a session', async () => {
    let result = await request('refresh', 'refresh_token=invalid');
    assert.equal(result.response.status, 401);
    const expiredRefresh = jwt.sign({ id: user.id }, isolated.env.REFRESH_SECRET, { expiresIn: -1 });
    result = await request('refresh', `refresh_token=${expiredRefresh}`);
    assert.equal(result.response.status, 401);
    result = await request('login', null, { email: user.email, password: 'synthetic-password' });
    const refresh = cookieValue(result.response, 'refresh_token');
    user.is_active = false;
    result = await request('refresh', refresh);
    assert.equal(result.response.status, 401);
    result = await request('login', null, { email: user.email, password: 'synthetic-password' });
    assert.equal(result.response.status, 403);
    user.is_active = true;
});
