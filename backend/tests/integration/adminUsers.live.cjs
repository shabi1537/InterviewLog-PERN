// Opt-in ADM-01 check on the approved isolated PostgreSQL database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User } = require('../../models');
const { hashPassword } = require('../../utils/password.utils');
const { verifyConnectedTarget } = require('../../migrations/runner');

let server;
let base;
let collegeId;
const userIds = [];

async function request(method, path, body, cookie) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: { ...(body && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000),
    });
    return { response, body: await response.json() };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.ISOLATED_RUNTIME_DB_NAME, env.DB_NAME);
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, {
        name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT),
    });
    const app = require('../../app');
    server = await new Promise((resolve) => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;

    const suffix = crypto.randomUUID().slice(0, 12);
    const college = await College.create({ name: `ADM-01 College ${suffix}` });
    collegeId = college.id;
    const password = crypto.randomBytes(20).toString('hex');
    const users = [];
    for (const [name, role] of [['admin', 'ADMIN'], ['ordinary', 'USER']]) {
        const user = await User.create({
            full_name: `ADM-01 ${name}`, email: `adm01-${name}-${suffix}@example.invalid`,
            password: await hashPassword(password), start_date: '2022', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_id: college.id, role,
        });
        userIds.push(user.id);
        users.push(user);
    }
    const adminLogin = await request('POST', '/auth/login', { email: users[0].email, password });
    const ordinaryLogin = await request('POST', '/auth/login', { email: users[1].email, password });
    assert.equal(adminLogin.response.status, 200);
    assert.equal(ordinaryLogin.response.status, 200);
    const accessCookie = (response) => response.headers.getSetCookie()
        .find((part) => part.startsWith('access_token='))?.split(';')[0];
    const adminCookie = accessCookie(adminLogin.response);
    const ordinaryCookie = accessCookie(ordinaryLogin.response);
    assert.ok(adminCookie && ordinaryCookie);

    assert.equal((await request('GET', '/admin/users')).response.status, 401);
    assert.equal((await request('GET', '/admin/users', null, ordinaryCookie)).response.status, 403);
    const page = await request('GET', '/admin/users?limit=2', null, adminCookie);
    assert.equal(page.response.status, 200);
    assert.equal(page.body.data.users.length, 2);
    assert.deepEqual(new Set(page.body.data.users.map((item) => item.id)), new Set(userIds));
    assert.ok(!JSON.stringify(page.body).includes('password'));
    assert.ok(!JSON.stringify(page.body).includes('refresh_token'));
    assert.deepEqual(Object.keys(page.body.data.users[0]).sort(),
        ['id', 'full_name', 'email', 'role', 'is_active', 'college_id', 'createdAt'].sort());
    assert.equal(page.body.data.pagination.hasNextPage, true);
    const next = await request('GET', `/admin/users?limit=2&cursor=${encodeURIComponent(page.body.data.pagination.nextCursor)}`, null, adminCookie);
    assert.equal(next.response.status, 200);
    assert.ok(next.body.data.users.every((item) => !userIds.includes(item.id)));
    assert.equal((await request('GET', '/admin/users?limit=51', null, adminCookie)).response.status, 400);
    console.log('ADM-01 live admin listing, role denial, pagination and secret exclusion passed');
}

main().catch((error) => {
    console.error(`ADM-01 live check failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        for (const id of userIds) assert.equal(await User.destroy({ where: { id } }), 1);
        if (collegeId) assert.equal(await College.destroy({ where: { id: collegeId } }), 1);
        console.log(`Scoped cleanup: users=${userIds.length}, colleges=${collegeId ? 1 : 0}`);
    } catch (error) {
        console.error(`Scoped cleanup failed: ${error.name}`);
        process.exitCode = 1;
    } finally {
        if (server) {
            server.closeAllConnections();
            await new Promise((resolve) => server.close(resolve));
        }
        await sequelize.close();
    }
});
