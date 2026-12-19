// Opt-in USR-01 verification against the approved disposable PostgreSQL target.
const assert = require('node:assert/strict');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { User, Interview } = require('../../models');
const { generateAccessToken } = require('../../utils/jwt.util');
const { verifyConnectedTarget } = require('../../migrations/runner');

const viewerId = 'cf649db7-e2bd-4572-9ec6-8f358337666a';
const otherId = 'c98047ff-e8af-4342-8609-2e940a75d63b';
const createdIds = [];

async function stats(cookie, suffix = '') {
    const response = await fetch(`http://127.0.0.1:5000/api/user/me/stats${suffix}`, {
        headers: cookie ? { Cookie: cookie } : {},
        signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, body: await response.json() };
}

function cookie(user) {
    return `access_token=${generateAccessToken({ id: user.id, email: user.email })}`;
}

function expectCounts(result, expected) {
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, {
        success: true, message: 'User Stats Fetched', data: expected,
    });
    assert.ok(Object.values(result.body.data).every(Number.isInteger));
}

async function createInterview(user, status) {
    const record = await Interview.create({
        title: 'USR-01 synthetic statistics fixture', company_name: 'Example Company',
        role: 'Engineer', difficulty: 'medium', job_type: 'oncampus(internship)',
        interview_date: '2026-01-01', description: 'Disposable statistics verification',
        user_id: user.id, college_id: user.college_id, status,
    });
    createdIds.push(record.id);
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.ISOLATED_RUNTIME_DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    await verifyConnectedTarget(sequelize, {
        name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT),
    });
    const viewer = await User.findByPk(viewerId);
    const other = await User.findByPk(otherId);
    assert.ok(viewer?.email?.endsWith('@example.invalid'));
    assert.ok(other?.email?.endsWith('@example.invalid'));
    assert.equal(await Interview.count({ where: { user_id: viewerId } }), 0);
    assert.equal(await Interview.count({ where: { user_id: otherId } }), 0);

    expectCounts(await stats(cookie(viewer)), { total: 0, approved: 0, pending: 0, rejected: 0 });
    assert.equal((await stats()).status, 401);
    assert.equal((await stats('access_token=invalid')).status, 401);

    await createInterview(viewer, 'APPROVED');
    await createInterview(viewer, 'PENDING');
    await createInterview(viewer, 'REJECTED');
    await createInterview(other, 'APPROVED');
    expectCounts(await stats(cookie(viewer)), { total: 3, approved: 1, pending: 1, rejected: 1 });
    expectCounts(await stats(cookie(viewer), `?userId=${otherId}`), { total: 3, approved: 1, pending: 1, rejected: 1 });
    expectCounts(await stats(cookie(other)), { total: 1, approved: 1, pending: 0, rejected: 0 });
    console.log('USR-01 live HTTP: zero, populated, other-user isolation, authentication and response contract passed');
    console.log(`Created interview fixture IDs: ${createdIds.join(', ')}`);
}

main().catch((error) => {
    console.error(`USR-01 live verification failed: ${error.name}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        if (createdIds.length) {
            const deleted = await Interview.destroy({ where: { id: createdIds } });
            assert.equal(deleted, createdIds.length);
            console.log(`Scoped cleanup: ${deleted} USR-01 interview fixtures removed`);
        }
    } catch (error) {
        console.error(`USR-01 scoped cleanup failed: ${error.name}`);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
});
