// Opt-in COL-01 verification on the approved isolated database only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { createServer } = require('node:http');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { verifyConnectedTarget } = require('../../migrations/runner');
const { College, User, Friendship, EmailVerification } = require('../../models');

let link;
require('../../utils/email.util').sendEmail = async ({ html }) => {
    link = html.match(/href="([^"]+)"/)?.[1];
    assert.ok(link);
    return { messageId: 'synthetic-no-delivery' };
};
const server = createServer(require('../../app'));
const ids = { users: [], friendships: [] };
const email = `col01-${crypto.randomUUID()}@example.invalid`;
let base;

async function request(path, options = {}) {
    const response = await fetch(`${base}/api${path}`, {
        method: options.method || 'GET',
        headers: {
            ...(options.userId && { Cookie: `access_token=${jwt.sign({ id: options.userId }, env.JWT_SECRET)}` }),
            ...(options.body && { 'Content-Type': 'application/json' }),
        },
        ...(options.body && { body: JSON.stringify(options.body) }),
    });
    return { status: response.status, body: await response.json() };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, { name: env.DB_NAME, user: env.DB_USER,
        host: env.DB_HOST, port: Number(env.DB_PORT) });

    const suffix = crypto.randomUUID().slice(0, 8);
    const college = await College.findOne({ where: { aishe_code: 'C-32870' } });
    const outside = await College.findOne({ where: { aishe_code: 'U-0001' } }) ||
        await College.findOne({ where: { institution_category: 'universities' } });
    assert.ok(college && outside && college.id !== outside.id);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    let result = await request('/colleges?q=Maharaja%20Agrasen');
    assert.equal(result.status, 200);
    assert.ok(result.body.data.items.some((item) => item.id === college.id && item.name === college.name));
    assert.ok(result.body.data.items.length <= 20);
    const firstPage = await request('/colleges?q=Delhi&limit=2');
    assert.equal(firstPage.status, 200);
    assert.equal(firstPage.body.data.items.length, 2);
    assert.equal(firstPage.body.data.hasMore, true);
    const nextPage = await request(`/colleges?q=Delhi&limit=2&cursor=${encodeURIComponent(firstPage.body.data.nextCursor)}`);
    assert.equal(nextPage.status, 200);
    assert.ok(nextPage.body.data.items.every((item) =>
        !firstPage.body.data.items.some((earlier) => earlier.id === item.id)));
    assert.equal((await request('/colleges?limit=50&q=Delhi')).status, 400);

    const password = crypto.randomBytes(18).toString('hex');
    const fields = { full_name: 'COL-01 Student', email, password, confirm_password: password,
        college_id: college.id, start_date: 2022,
        end_date: 2026, branch: 'CSE', stream: 'Engineering', avatar_key: 'default' };
    result = await request('/auth/signup', { method: 'POST', body: { ...fields, college_id: crypto.randomUUID() } });
    assert.equal(result.status, 400);
    result = await request('/auth/signup', { method: 'POST', body: { ...fields, college_name: 'Unlisted' } });
    assert.equal(result.status, 400);
    assert.equal(await EmailVerification.count({ where: { email } }), 0);
    result = await request('/auth/signup', { method: 'POST', body: fields });
    assert.equal(result.status, 201);
    const pending = await EmailVerification.findOne({ where: { email } });
    assert.equal(pending.college_name, college.name);
    const token = new URL(link).searchParams.get('token');
    assert.ok(token);
    result = await request(`/auth/verify-email?token=${encodeURIComponent(token)}`);
    assert.equal(result.status, 200);
    const owner = await User.findOne({ where: { email } });
    assert.equal(owner.college_id, college.id);
    ids.users.push(owner.id);

    const fakeHash = await bcrypt.hash(crypto.randomBytes(12).toString('hex'), 4);
    const studentFields = { password: fakeHash, start_date: '2022', end_date: '2026',
        branch: 'CSE', stream: 'Engineering', avatar_key: 'default' };
    const peer = await User.create({ ...studentFields, full_name: 'COL-01 Peer',
        email: `col01-peer-${suffix}@example.invalid`, college_id: college.id });
    ids.users.push(peer.id);
    const external = await User.create({ ...studentFields, full_name: 'COL-01 External',
        email: `col01-external-${suffix}@example.invalid`, college_id: outside.id });
    ids.users.push(external.id);

    result = await request('/college-people?limit=11&offset=0', { userId: owner.id });
    assert.equal(result.status, 200);
    assert.ok(result.body.data.some((item) => item.id === peer.id));
    assert.ok(result.body.data.every((item) => item.id !== external.id && !('email' in item) && !('password' in item)));
    assert.equal((await request(`/college-people/${external.id}`, { userId: owner.id })).status, 404);

    const [user_one, user_two] = [owner.id, peer.id].sort();
    const friendship = await Friendship.create({ user_one, user_two, sender_id: owner.id,
        receiver_id: peer.id, status: 'ACCEPTED' });
    ids.friendships.push(friendship.id);
    result = await request('/college-people?limit=11&offset=0', { userId: owner.id });
    assert.equal(result.status, 200);
    assert.ok(result.body.data.every((item) => item.id !== peer.id));
    console.log('COL-01 isolated college selection, association and discovery passed');
}

main().catch((error) => {
    console.error(`COL-01 isolated check failed: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        if (ids.friendships.length) await Friendship.destroy({ where: { id: ids.friendships } });
        if (ids.users.length) await User.destroy({ where: { id: ids.users } });
        await EmailVerification.destroy({ where: { email } });
    } finally {
        if (server.listening) await new Promise((resolve) => server.close(resolve));
        await sequelize.close();
    }
});
