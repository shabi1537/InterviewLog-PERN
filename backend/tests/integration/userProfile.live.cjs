// Opt-in USR-02 workflow. Uses only synthetic users in the approved isolated database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createServer } = require('node:http');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { verifyConnectedTarget } = require('../../migrations/runner');
const { College, User } = require('../../models');
const { hashPassword, comparePassword } = require('../../utils/password.utils');
const { generateAccessToken } = require('../../utils/jwt.util');

const server = createServer(require('../../app'));
const ids = [];
let base;
async function request(path, user, method = 'GET', body) {
    const response = await fetch(`${base}/api${path}`, {
        method, headers: { Cookie: `access_token=${generateAccessToken({ id: user.id, email: user.email })}`,
            ...(body && { 'Content-Type': 'application/json' }) },
        ...(body && { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json(), cookies: response.headers.get('set-cookie') };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, { name: env.DB_NAME, user: env.DB_USER,
        host: env.DB_HOST, port: Number(env.DB_PORT) });
    const college = await College.findOne({ where: { aishe_code: 'C-32870' } });
    const outside = await College.findOne({ where: { institution_category: 'universities' } });
    assert.ok(college && outside && college.id !== outside.id);
    const password = crypto.randomBytes(16).toString('hex');
    const baseFields = { password: await hashPassword(password), start_date: '2022', end_date: '2026',
        branch: 'CSE', stream: 'B.Tech', avatar_key: 'default' };
    const suffix = crypto.randomUUID();
    const owner = await User.create({ ...baseFields, full_name: 'USR-02 Owner',
        email: `usr02-owner-${suffix}@example.invalid`, college_id: college.id });
    ids.push(owner.id);
    const peer = await User.create({ ...baseFields, full_name: 'USR-02 Peer',
        email: `usr02-peer-${suffix}@example.invalid`, college_id: college.id });
    ids.push(peer.id);
    const external = await User.create({ ...baseFields, full_name: 'USR-02 External',
        email: `usr02-external-${suffix}@example.invalid`, college_id: outside.id });
    ids.push(external.id);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    const profile = await request('/user/me', owner);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.data.email, owner.email);
    assert.equal(profile.body.data.college.id, college.id);
    assert.equal(profile.body.data.college.state_name, college.state_name);
    assert.ok(!('password' in profile.body.data) && !('refresh_token' in profile.body.data));
    assert.deepEqual((await request('/user/me/stats', owner)).body.data,
        { total: 0, approved: 0, pending: 0, rejected: 0 });

    const updated = await request('/user/me', owner, 'PATCH', { full_name: 'USR-02 Updated', end_date: 2027 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.full_name, 'USR-02 Updated');
    for (const invalid of [{ role: 'ADMIN' }, { college_id: outside.id },
        { password: 'bad' }, { avatar_key: 'unlisted.png' }, { end_date: 2023 }]) {
        assert.equal((await request('/user/me', owner, 'PATCH', invalid)).status, 400);
    }
    await owner.reload();
    assert.equal(owner.role, 'USER');
    assert.equal(owner.college_id, college.id);
    assert.equal(owner.end_date, '2027');

    const publicProfile = await request(`/college-people/${peer.id}`, owner);
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.body.data.user.college.id, college.id);
    assert.ok(!('email' in publicProfile.body.data.user));
    assert.ok(!('password' in publicProfile.body.data.user));
    assert.equal((await request(`/college-people/${external.id}`, owner)).status, 404);

    assert.equal((await request('/user/me/change-password', owner, 'PATCH',
        { oldPassword: 'incorrect', newPassword: 'replacement-password' })).status, 401);
    const changed = await request('/user/me/change-password', owner, 'PATCH',
        { oldPassword: password, newPassword: 'replacement-password' });
    assert.equal(changed.status, 200);
    assert.ok(changed.cookies?.includes('access_token='));
    assert.ok(changed.cookies?.includes('refresh_token='));
    await owner.reload();
    assert.equal(await comparePassword('replacement-password', owner.password), true);
    assert.equal(owner.refresh_token, null);

    peer.refresh_token = 'synthetic-api01-refresh';
    await peer.save();
    assert.equal((await request('/auth/change-password', peer, 'POST',
        { oldPassword: password, newPassword: password })).status, 400);
    const legacyChanged = await request('/auth/change-password', peer, 'POST',
        { oldPassword: password, newPassword: 'api01-new-password' });
    assert.equal(legacyChanged.status, 200);
    assert.ok(legacyChanged.cookies?.includes('access_token='));
    assert.ok(legacyChanged.cookies?.includes('refresh_token='));
    await peer.reload();
    assert.equal(await comparePassword('api01-new-password', peer.password), true);
    assert.equal(peer.refresh_token, null);
    console.log('USR-02 isolated owner/public profiles, edit restrictions, zero stats and password change passed');
}

main().catch((error) => { console.error(`USR-02 isolated workflow failed: ${error.message}`); process.exitCode = 1; })
    .finally(async () => {
        try {
            if (ids.length) assert.equal(await User.destroy({ where: { id: ids } }), ids.length);
        } finally {
            if (server.listening) await new Promise((resolve) => server.close(resolve));
            await sequelize.close();
        }
    });
