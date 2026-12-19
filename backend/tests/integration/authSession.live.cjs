// Opt-in AUTH-SESSION-01 check on the explicitly approved disposable target.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User } = require('../../models');
const { hashPassword } = require('../../utils/password.utils');
const { verifyConnectedTarget } = require('../../migrations/runner');

const created = { user: null, college: null };
const base = 'http://127.0.0.1:5000/api/auth';

async function request(path, cookies, body) {
    const response = await fetch(`${base}/${path}`, {
        method: path === 'me' ? 'GET' : 'POST',
        headers: {
            ...(cookies && { Cookie: cookies }),
            ...(body && { 'Content-Type': 'application/json' }),
        },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000),
    });
    return { response, data: await response.json() };
}

function cookie(response, name) {
    return response.headers.getSetCookie().find((value) => value.startsWith(`${name}=`))?.split(';')[0];
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.ISOLATED_RUNTIME_DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, {
        name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT),
    });

    const suffix = crypto.randomUUID().slice(0, 12);
    const email = `auth-session-${suffix}@example.invalid`;
    const password = crypto.randomBytes(24).toString('hex');
    const college = await College.create({ name: `AUTH-SESSION-01 College ${suffix}` });
    created.college = college.id;
    const user = await User.create({
        full_name: 'AUTH-SESSION-01 Synthetic User', email,
        password: await hashPassword(password), start_date: '2022', end_date: '2026',
        branch: 'CSE', stream: 'Engineering', college_id: college.id,
    });
    created.user = user.id;

    let result = await request('login', null, { email, password });
    assert.equal(result.response.status, 200);
    assert.deepEqual(Object.keys(result.data.data).sort(), ['email', 'id', 'role']);
    const access = cookie(result.response, 'access_token');
    const refresh = cookie(result.response, 'refresh_token');
    assert.ok(access && refresh);
    result = await request('me', `${access}; ${refresh}`);
    assert.equal(result.response.status, 200);
    assert.equal(result.data.data.id, user.id);
    assert.ok(!JSON.stringify(result.data).includes('refresh_token'));

    const expired = jwt.sign({ id: user.id }, env.JWT_SECRET, { expiresIn: -1 });
    result = await request('me', `access_token=${expired}; ${refresh}`);
    assert.equal(result.response.status, 401);
    assert.equal(result.data.errorCode, 'TOKEN_EXPIRED');
    result = await request('refresh', `access_token=${expired}; ${refresh}`);
    assert.equal(result.response.status, 200);
    const nextAccess = cookie(result.response, 'access_token');
    const nextRefresh = cookie(result.response, 'refresh_token');
    assert.notEqual(nextRefresh, refresh);
    result = await request('me', `${nextAccess}; ${nextRefresh}`);
    assert.equal(result.response.status, 200);
    result = await request('refresh', refresh);
    assert.equal(result.response.status, 401);

    result = await request('logout', `access_token=${expired}; ${nextRefresh}`);
    assert.equal(result.response.status, 200);
    assert.ok(result.response.headers.getSetCookie().some((value) => value.startsWith('refresh_token=;')));
    result = await request('refresh', nextRefresh);
    assert.equal(result.response.status, 401);
    result = await request('me');
    assert.equal(result.response.status, 401);
    console.log('AUTH-SESSION-01 live login, reload, expiry, refresh rotation, invalid refresh and logout passed');
}

main().catch((error) => {
    console.error(`AUTH-SESSION-01 live test failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        if (created.user) {
            const deleted = await User.destroy({ where: { id: created.user } });
            assert.equal(deleted, 1);
        }
        if (created.college) {
            const deleted = await College.destroy({ where: { id: created.college } });
            assert.equal(deleted, 1);
        }
        console.log(`Scoped cleanup: users=${created.user ? 1 : 0}, colleges=${created.college ? 1 : 0}`);
    } catch (error) {
        console.error(`Scoped cleanup failed: ${error.name}`);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
});
