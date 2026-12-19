// Opt-in AUTH-REC-01 HTTP check on the approved isolated PostgreSQL target.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User, PasswordReset } = require('../../models');
const { hashPassword, comparePassword } = require('../../utils/password.utils');
const { verifyConnectedTarget } = require('../../migrations/runner');
const mail = require('../../utils/email.util');

let server;
let capturedMail;
let createdUser;
let createdCollege;
let email;
let base;

// Capture only in this process; isolated mode never creates an SMTP transport.
mail.sendEmail = async (message) => { capturedMail = message; return { messageId: 'captured' }; };

async function request(method, path, body, cookies) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: {
            ...(body && { 'Content-Type': 'application/json' }),
            ...(cookies && { Cookie: cookies }),
        },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000),
    });
    return { response, body: await response.json() };
}

function cookie(response, name) {
    return response.headers.getSetCookie().find((part) => part.startsWith(`${name}=`))?.split(';')[0];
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
    const app = require('../../app');
    server = await new Promise((resolve) => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;

    const suffix = crypto.randomUUID().slice(0, 12);
    email = `auth-rec-${suffix}@example.invalid`;
    const oldPassword = crypto.randomBytes(20).toString('hex');
    const newPassword = crypto.randomBytes(20).toString('hex');
    const college = await College.create({ name: `AUTH-REC-01 College ${suffix}` });
    createdCollege = college.id;
    const user = await User.create({
        full_name: 'AUTH-REC-01 Synthetic User', email,
        password: await hashPassword(oldPassword), start_date: '2022', end_date: '2026',
        branch: 'CSE', stream: 'Engineering', college_id: college.id,
    });
    createdUser = user.id;

    let result = await request('POST', '/auth/login', { email, password: oldPassword });
    assert.equal(result.response.status, 200);
    const oldRefresh = cookie(result.response, 'refresh_token');
    assert.ok(oldRefresh);

    result = await request('POST', '/auth/forgot-password', { email: email.toUpperCase() });
    assert.equal(result.response.status, 200);
    const genericMessage = result.body.message;
    assert.ok(capturedMail?.html);
    const href = capturedMail.html.match(/href="([^"]+)"/)?.[1];
    const link = new URL(href);
    assert.equal(link.pathname, '/reset-password');
    assert.equal(link.origin, new URL(env.FRONTEND_URL).origin);
    const token = link.searchParams.get('token');
    assert.match(token, /^[a-f0-9]{64}$/);
    const record = await PasswordReset.findOne({ where: { email } });
    assert.equal(record.token, crypto.createHash('sha256').update(token).digest('hex'));
    assert.ok(record.expires_at > new Date());

    capturedMail = null;
    result = await request('POST', '/auth/forgot-password', { email: `unknown-${suffix}@example.invalid` });
    assert.equal(result.response.status, 200);
    assert.equal(result.body.message, genericMessage);
    assert.equal(capturedMail, null);

    result = await request('GET', `/password-reset/verify/${token}`);
    assert.equal(result.response.status, 200);
    result = await request('GET', `/password-reset/verify/${'a'.repeat(64)}`);
    assert.equal(result.response.status, 400);
    result = await request('GET', '/password-reset/verify/not-hex');
    assert.equal(result.response.status, 400);
    const expiredToken = crypto.randomBytes(32).toString('hex');
    await PasswordReset.create({
        email, token: crypto.createHash('sha256').update(expiredToken).digest('hex'),
        expires_at: new Date(Date.now() - 1000),
    });
    result = await request('POST', `/auth/reset-password?token=${expiredToken}`, {
        newPassword, confirmPassword: newPassword,
    });
    assert.equal(result.response.status, 400);

    result = await request('POST', `/auth/reset-password?token=${token}`, {
        newPassword, confirmPassword: 'different-password',
    });
    assert.equal(result.response.status, 400);
    const beforeValidReset = await User.findByPk(user.id);
    assert.equal(await comparePassword(oldPassword, beforeValidReset.password), true);
    assert.equal(beforeValidReset.refresh_token, oldRefresh.split('=')[1]);

    result = await request('POST', `/auth/reset-password?token=${token}`, {
        newPassword, confirmPassword: newPassword,
    });
    assert.equal(result.response.status, 200);
    assert.equal(await PasswordReset.count({ where: { email } }), 0);
    const afterValidReset = await User.findByPk(user.id);
    assert.equal(afterValidReset.refresh_token, null);
    result = await request('POST', '/auth/refresh', null, oldRefresh);
    assert.equal(result.response.status, 401);
    result = await request('POST', `/auth/reset-password?token=${token}`, {
        newPassword, confirmPassword: newPassword,
    });
    assert.equal(result.response.status, 400);
    result = await request('POST', '/auth/login', { email, password: oldPassword });
    assert.equal(result.response.status, 401);
    result = await request('POST', '/auth/login', { email, password: newPassword });
    assert.equal(result.response.status, 200);
    console.log('AUTH-REC-01 live recovery, digest, expiry, single use, password change and session revocation passed');
}

main().catch((error) => {
    console.error(`AUTH-REC-01 live check failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        if (email) {
            const records = await PasswordReset.findAll({ where: { email }, attributes: ['id'] });
            for (const record of records) await PasswordReset.destroy({ where: { id: record.id } });
        }
        if (createdUser) assert.equal(await User.destroy({ where: { id: createdUser } }), 1);
        if (createdCollege) assert.equal(await College.destroy({ where: { id: createdCollege } }), 1);
        console.log(`Scoped cleanup: user=${createdUser ? 1 : 0}, college=${createdCollege ? 1 : 0}`);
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
