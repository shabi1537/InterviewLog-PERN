// Opt-in EXP-01 HTTP/security check on the explicitly approved disposable target.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { User, College, Interview } = require('../../models');
const { generateAccessToken } = require('../../utils/jwt.util');
const { verifyConnectedTarget } = require('../../migrations/runner');

const created = { college: null, users: [], interviews: [] };
const base = 'http://127.0.0.1:5000/api';

function cookie(user) {
    return `access_token=${generateAccessToken({ id: user.id, email: user.email })}`;
}

async function request(method, path, user, body) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: {
            ...(user && { Cookie: cookie(user) }),
            ...(body && { 'Content-Type': 'application/json' }),
        },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, body: await response.json() };
}

async function interview(user, status, label) {
    const record = await Interview.create({
        title: `EXP-01 ${label} interview`, company_name: 'Synthetic Company',
        role: 'Engineer', difficulty: 'medium', job_type: 'oncampus(internship)',
        interview_date: '2026-01-01', description: 'Synthetic moderation visibility record',
        user_id: user.id, college_id: user.college_id, status,
    });
    created.interviews.push(record.id);
    return record;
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
    const originalCrossCollege = await User.findByPk('cf649db7-e2bd-4572-9ec6-8f358337666a');
    assert.ok(originalCrossCollege?.email?.endsWith('@example.invalid'));
    const suffix = crypto.randomUUID().slice(0, 12);
    created.college = await College.create({ name: `EXP-01 College ${suffix}` });
    for (const [name, role] of [['a', 'USER'], ['b', 'USER'], ['admin', 'ADMIN']]) {
        const user = await User.create({
            full_name: `EXP-01 Synthetic ${name}`, email: `exp01-${name}-${suffix}@example.invalid`,
            password: 'SYNTHETIC_NO_LOGIN_HASH', start_date: '2022', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_id: created.college.id, role,
        });
        created.users.push(user);
    }
    const [a, b, admin] = created.users;
    const aApproved = await interview(a, 'APPROVED', 'a approved');
    const aPending = await interview(a, 'PENDING', 'a pending');
    const aRejected = await interview(a, 'REJECTED', 'a rejected');
    const bApproved = await interview(b, 'APPROVED', 'b approved');
    const bPending = await interview(b, 'PENDING', 'b pending');
    const bRejected = await interview(b, 'REJECTED', 'b rejected');
    const crossApproved = await interview(originalCrossCollege, 'APPROVED', 'cross college');

    let result = await request('GET', '/interview-experiences/college?status=PENDING&limit=10', a);
    assert.equal(result.status, 200);
    const discovered = result.body.data.experiences.map((item) => item.id);
    console.log(`College discovery IDs: ${discovered.join(', ')}`);
    assert.deepEqual(new Set(discovered), new Set([aApproved.id, bApproved.id]));
    result = await request('GET', '/interview-experiences/college?limit=1', a);
    assert.equal(result.status, 200);
    assert.equal(result.body.data.experiences.length, 1);
    assert.equal(result.body.data.pagination.hasNextPage, true);
    assert.ok(result.body.data.pagination.nextCursor);
    assert.equal((await request('GET', `/interview-experiences/college/${bApproved.id}`, a)).status, 200);
    for (const id of [bPending.id, bRejected.id, crossApproved.id]) {
        assert.equal((await request('GET', `/interview-experiences/college/${id}`, a)).status, 404);
    }
    result = await request('GET', '/interview-experiences/', a);
    assert.equal(result.status, 200);
    assert.deepEqual(new Set(result.body.data.map((item) => item.id)), new Set([aApproved.id, aPending.id, aRejected.id]));
    assert.equal((await request('GET', `/interview-experiences/${aPending.id}`, a)).status, 200);
    assert.equal((await request('GET', `/interview-experiences/${bPending.id}`, a)).status, 404);

    const before = await Interview.findByPk(bApproved.id);
    const beforeTitle = before.title;
    assert.equal((await request('PATCH', `/interview-experiences/${bApproved.id}`, a, { title: 'Unauthorized title' })).status, 404);
    assert.equal((await request('DELETE', `/interview-experiences/${bApproved.id}`, a)).status, 404);
    const after = await Interview.findByPk(bApproved.id);
    assert.equal(after.title, beforeTitle);
    assert.equal(after.status, 'APPROVED');
    const ownerEdit = await request('PATCH', `/interview-experiences/${bApproved.id}`, b, { title: 'EXP-01 owner revised content' });
    assert.equal(ownerEdit.status, 200);
    assert.equal(ownerEdit.body.data.status, 'PENDING');
    assert.equal((await Interview.findByPk(bApproved.id)).status, 'PENDING');
    assert.equal((await request('GET', `/interview-experiences/college/${bApproved.id}`, a)).status, 404);
    for (const body of [{ status: 'APPROVED' }, { user_id: b.id }, { college_id: b.college_id }]) {
        assert.equal((await request('PATCH', `/interview-experiences/${aPending.id}`, a, body)).status, 400);
    }
    assert.equal((await request('POST', '/interview-experiences/', a, { status: 'APPROVED', user_id: b.id })).status, 400);
    const valid = await request('POST', '/interview-experiences/', a, {
        title: 'EXP-01 valid submission', company_name: 'Synthetic Company', role: 'Engineer',
        job_type: 'oncampus(internship)', interview_date: '2026-01-01',
        description: 'Synthetic authorized submission',
    });
    assert.equal(valid.status, 201);
    created.interviews.push(valid.body.data.id);
    assert.equal(valid.body.data.user_id, a.id);
    assert.equal(valid.body.data.college_id, a.college_id);
    assert.equal(valid.body.data.status, 'PENDING');
    assert.equal((await request('PATCH', `/interview-experiences/${aPending.id}`, a, { title: 'EXP-01 edited pending' })).status, 200);
    assert.equal((await request('GET', '/admin/interviews/pending', a)).status, 403);
    assert.equal((await request('GET', '/admin/interviews/pending')).status, 401);
    result = await request('GET', '/admin/interviews/pending', admin);
    assert.equal(result.status, 200);
    assert.ok(result.body.data.experiences.some((item) => item.id === bPending.id));
    assert.equal((await request('GET', `/admin/interviews/pending/${bPending.id}`, admin)).status, 200);
    assert.equal((await request('PATCH', `/admin/interviews/${bPending.id}/approve`, a)).status, 403);
    assert.equal((await request('PATCH', `/admin/interviews/${bPending.id}/approve`, admin)).status, 200);
    assert.equal((await Interview.findByPk(bPending.id)).status, 'APPROVED');
    assert.equal((await request('PATCH', `/admin/interviews/${bApproved.id}/approve`, admin)).status, 200);
    assert.equal((await Interview.findByPk(bApproved.id)).status, 'APPROVED');
    assert.equal((await request('PATCH', `/admin/interviews/${aPending.id}/reject`, admin, { reason: 'Spam' })).status, 200);
    assert.equal((await Interview.findByPk(aPending.id)).status, 'REJECTED');
    assert.equal((await request('PATCH', `/admin/interviews/${bPending.id}/approve`, admin)).status, 400);
    result = await request('GET', '/user/me/stats', a);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.data, { total: 4, approved: 1, pending: 1, rejected: 2 });
    assert.equal((await request('GET', '/interview-experiences/college')).status, 401);
    console.log('EXP-01 live HTTP authorization, moderation, ownership, pagination and statistics passed');
    console.log(`Fixture IDs: college=${created.college.id}; users=${created.users.map((user) => user.id).join(',')}; interviews=${created.interviews.join(',')}`);
}

main().catch((error) => {
    console.error(`EXP-01 live verification failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        const removedInterviews = created.interviews.length
            ? await Interview.destroy({ where: { id: created.interviews } }) : 0;
        const userIds = created.users.map((user) => user.id);
        const removedUsers = userIds.length ? await User.destroy({ where: { id: userIds } }) : 0;
        const removedColleges = created.college
            ? await College.destroy({ where: { id: created.college.id } }) : 0;
        assert.equal(removedInterviews, created.interviews.length);
        assert.equal(removedUsers, userIds.length);
        assert.equal(removedColleges, created.college ? 1 : 0);
        console.log(`Scoped cleanup: interviews=${removedInterviews}, users=${removedUsers}, colleges=${removedColleges}`);
    } catch (error) {
        console.error(`EXP-01 scoped cleanup failed: ${error.name}`);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
});
