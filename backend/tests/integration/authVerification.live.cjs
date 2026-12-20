// Opt-in AUTH-VER-01 smoke against the explicitly approved disposable database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createServer } = require('node:http');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { verifyConnectedTarget } = require('../../migrations/runner');
const { User, College, EmailVerification } = require('../../models');

let link;
require('../../utils/email.util').sendEmail = async ({ html }) => {
    link = html.match(/href="([^"]+)"/)?.[1];
    assert.ok(link, 'Verification link missing');
    return { messageId: 'synthetic-no-delivery' };
};
const app = require('../../app');
const server = createServer(app);
let base;
let email;
let createdUser;
let createdCollege;

async function request(path, method = 'GET', body, cookie) {
    const response = await fetch(`${base}/api/auth/${path}`, {
        method,
        headers: { ...(body && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
        ...(body && { body: JSON.stringify(body) }),
    });
    return { response, data: await response.json() };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, { name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT) });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    const suffix = crypto.randomUUID().slice(0, 12);
    email = `auth-ver-${suffix}@example.invalid`;
    const password = crypto.randomBytes(18).toString('hex');
    const fields = { full_name: 'Synthetic Verification', email, password, confirm_password: password,
        college_name: `AUTH-VER-01 College ${suffix}`, start_date: 2022, end_date: 2026,
        branch: 'CSE', stream: 'Engineering', avatar_type: 'PRESET', avatar_key: 'default' };
    let result = await request('signup', 'POST', fields);
    assert.equal(result.response.status, 201);
    const pending = await EmailVerification.findOne({ where: { email } });
    assert.ok(pending);
    assert.equal(await User.count({ where: { email } }), 0);
    const token = new URL(link).searchParams.get('token');
    assert.ok(token);
    assert.notEqual(pending.token, token);
    assert.equal(new URL(link).pathname, '/verify-email');
    const originalLink = link;
    result = await request('resend-email', 'POST', { email });
    assert.equal(result.response.status, 200);
    assert.equal(link, originalLink, 'Immediate resend should be throttled');
    await pending.update({ expires_at: new Date(Date.now() - 1000) }, { silent: true });
    result = await request(`verify-email?token=${encodeURIComponent(token)}`);
    assert.equal(result.response.status, 400);
    await sequelize.query('UPDATE email_verifications SET updated_at = :earlier WHERE id = :id', {
        replacements: { earlier: new Date(Date.now() - 61 * 1000), id: pending.id },
    });
    result = await request('resend-email', 'POST', { email });
    assert.equal(result.response.status, 200);
    assert.notEqual(link, originalLink);
    const replacementToken = new URL(link).searchParams.get('token');
    assert.ok(replacementToken);

    result = await request('login', 'POST', { email, password });
    assert.notEqual(result.response.status, 200);
    result = await request('signup', 'POST', fields);
    assert.equal(result.response.status, 409);
    result = await request(`verify-email?token=${encodeURIComponent(replacementToken)}`);
    assert.equal(result.response.status, 200);
    result = await request(`verify-email?token=${encodeURIComponent(replacementToken)}`);
    assert.equal(result.response.status, 400);
    assert.equal(await EmailVerification.count({ where: { email } }), 0);
    const user = await User.findOne({ where: { email } });
    assert.ok(user);
    createdUser = user.id;
    createdCollege = user.college_id;

    result = await request('login', 'POST', { email, password });
    assert.equal(result.response.status, 200);
    const cookies = result.response.headers.getSetCookie();
    const access = cookies.find((value) => value.startsWith('access_token='))?.split(';')[0];
    const refresh = cookies.find((value) => value.startsWith('refresh_token='))?.split(';')[0];
    assert.ok(access && refresh);
    result = await request('me', 'GET', null, `${access}; ${refresh}`);
    assert.equal(result.response.status, 200);
    result = await request('logout', 'POST', null, `${access}; ${refresh}`);
    assert.equal(result.response.status, 200);
    console.log('AUTH-VER-01 isolated signup, digest, verification, single-use, login, me, logout passed');
}

main().catch((error) => { console.error(`AUTH-VER-01 smoke failed: ${error.message}`); process.exitCode = 1; })
    .finally(async () => {
        try {
            if (!createdUser && email) {
                const user = await User.findOne({ where: { email } });
                if (user) { createdUser = user.id; createdCollege = user.college_id; }
            }
            if (createdUser) await User.destroy({ where: { id: createdUser } });
            if (email) await EmailVerification.destroy({ where: { email } });
            if (createdCollege) await College.destroy({ where: { id: createdCollege } });
        } finally {
            await new Promise((resolve) => server.close(resolve));
            await sequelize.close();
        }
    });
