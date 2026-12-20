// Opt-in EXP-02 workflow on the explicitly approved isolated PostgreSQL target.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User, Interview } = require('../../models');
const { generateAccessToken } = require('../../utils/jwt.util');
const { verifyConnectedTarget } = require('../../migrations/runner');

const created = { collegeId: null, userIds: [], interviewIds: [] };
let server;
let base;

async function request(method, path, user, body) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: {
            ...(user && { Cookie: `access_token=${generateAccessToken({ id: user.id, email: user.email })}` }),
            ...(body && { 'Content-Type': 'application/json' }),
        },
        ...(body && { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, body: await response.json() };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.ISOLATED_RUNTIME_DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, { name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT) });
    const app = require('../../app');
    server = await new Promise(resolve => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;

    const suffix = crypto.randomUUID().slice(0, 12);
    const college = await College.create({ name: `EXP-02 College ${suffix}` });
    created.collegeId = college.id;
    const users = [];
    for (const [name, role] of [['owner', 'USER'], ['peer', 'USER'], ['admin', 'ADMIN']]) {
        const user = await User.create({
            full_name: `EXP-02 ${name}`, email: `exp02-${name}-${suffix}@example.invalid`,
            password: 'SYNTHETIC_NO_LOGIN_HASH', start_date: '2022', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_id: college.id, role,
        });
        created.userIds.push(user.id);
        users.push(user);
    }
    const [owner, peer, admin] = users;
    const input = {
        title: 'EXP-02 synthetic interview', company_name: 'Synthetic Company',
        role: 'Engineer', difficulty: 'medium', job_type: 'oncampus(internship)',
        interview_date: '2026-01-01', description: 'Synthetic workflow record',
    };
    const posted = await request('POST', '/interview-experiences', owner, input);
    assert.equal(posted.status, 201);
    const id = posted.body.data.id;
    created.interviewIds.push(id);
    assert.equal(posted.body.data.status, 'PENDING');
    assert.ok((await request('GET', '/interview-experiences', owner)).body.data.some(item => item.id === id));
    assert.equal((await request('GET', `/interview-experiences/${id}`, owner)).status, 200);
    assert.equal((await request('GET', `/interview-experiences/${id}`, peer)).status, 404);
    assert.equal((await request('GET', `/interview-experiences/college/${id}`, peer)).status, 404);
    assert.ok((await request('GET', '/admin/interviews/pending', admin)).body.data.experiences.some(item => item.id === id));
    assert.equal((await request('GET', `/admin/interviews/pending/${id}`, admin)).status, 200);
    assert.equal((await request('PATCH', `/admin/interviews/${id}/reject`, admin, {})).status, 400);
    assert.equal((await request('PATCH', `/admin/interviews/${id}/approve`, admin)).status, 200);
    assert.equal((await request('GET', `/interview-experiences/college/${id}`, peer)).status, 200);
    const revised = await request('PATCH', `/interview-experiences/${id}`, owner, { title: 'EXP-02 revised' });
    assert.equal(revised.status, 200);
    assert.equal(revised.body.data.status, 'PENDING');
    assert.equal((await request('GET', `/interview-experiences/college/${id}`, peer)).status, 404);
    assert.equal((await request('PATCH', `/admin/interviews/${id}/reject`, admin, { reason: 'Spam' })).status, 200);
    assert.equal((await Interview.findByPk(id)).status, 'REJECTED');
    assert.equal((await request('DELETE', `/interview-experiences/${id}`, peer)).status, 404);
    assert.equal((await request('DELETE', `/interview-experiences/${id}`, owner)).status, 200);
    created.interviewIds.pop();
    assert.equal(await Interview.findByPk(id), null);
    console.log('EXP-02 live submission, ownership, moderation, visibility, edit and deletion passed');
}

main().catch(error => {
    console.error(`EXP-02 live workflow failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        for (const id of created.interviewIds) assert.equal(await Interview.destroy({ where: { id } }), 1);
        for (const id of created.userIds) assert.equal(await User.destroy({ where: { id } }), 1);
        if (created.collegeId) assert.equal(await College.destroy({ where: { id: created.collegeId } }), 1);
        console.log(`Scoped cleanup: interviews=${created.interviewIds.length}, users=${created.userIds.length}, colleges=${created.collegeId ? 1 : 0}`);
    } catch (error) {
        console.error(`EXP-02 scoped cleanup failed: ${error.name}`);
        process.exitCode = 1;
    } finally {
        if (server) {
            server.closeAllConnections();
            await new Promise(resolve => server.close(resolve));
        }
        await sequelize.close();
    }
});
