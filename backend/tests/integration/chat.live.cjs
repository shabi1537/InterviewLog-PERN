// Opt-in CHAT-01 check against the approved isolated PostgreSQL target only.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User, Friendship, Conversation, Message } = require('../../models');
const { generateAccessToken } = require('../../utils/jwt.util');
const { verifyConnectedTarget } = require('../../migrations/runner');
const { markDeliveredService, markSeenService } = require('../../services/chat.service');

const created = { college: null, users: [], friendships: [], conversation: null, messages: [] };
let server;
let base;

async function request(method, path, user, body) {
    const response = await fetch(`${base}${path}`, {
        method,
        headers: {
            ...(user && { Cookie: `access_token=${generateAccessToken({ id: user.id })}` }),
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
    await verifyConnectedTarget(sequelize, {
        name: env.DB_NAME, user: env.DB_USER, host: env.DB_HOST, port: Number(env.DB_PORT),
    });

    const app = require('../../app');
    server = await new Promise(resolve => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;

    const suffix = randomUUID().slice(0, 12);
    const college = await College.create({ name: `CHAT-01 ${suffix}` });
    created.college = college.id;
    const users = [];
    for (const name of ['one', 'two', 'outsider']) {
        const user = await User.create({
            full_name: `CHAT-01 ${name}`,
            email: `chat01-${name}-${suffix}@example.invalid`, password: 'SYNTHETIC_NO_LOGIN_HASH',
            start_date: '2022', end_date: '2026', branch: 'CSE', stream: 'Engineering',
            college_id: college.id,
        });
        created.users.push(user.id);
        users.push(user);
    }
    const [one, two, outsider] = users;
    const relation = await Friendship.create({
        user_one: one.id < two.id ? one.id : two.id,
        user_two: one.id < two.id ? two.id : one.id,
        sender_id: one.id, receiver_id: two.id, status: 'PENDING',
    });
    created.friendships.push(relation.id);

    assert.equal((await request('POST', '/chat/conversations', one, { targetUserId: two.id })).status, 403);
    assert.equal((await request('PATCH', `/friends/request/${relation.id}/accept`, two)).status, 200);
    const [first, reverse] = await Promise.all([
        request('POST', '/chat/conversations', one, { targetUserId: two.id }),
        request('POST', '/chat/conversations', two, { targetUserId: one.id }),
    ]);
    assert.equal(first.status, 200);
    created.conversation = first.body.data.id;
    assert.equal(reverse.status, 200);
    assert.equal(reverse.body.data.id, created.conversation);
    assert.equal((await request('GET', `/chat/conversations/${created.conversation}`, outsider)).status, 404);
    assert.equal((await request('GET', `/chat/conversations/${created.conversation}/messages`, outsider)).status, 404);

    assert.equal((await request('POST', `/chat/conversations/${created.conversation}/messages`, one, { content: '   ' })).status, 400);
    const sent = await request('POST', `/chat/conversations/${created.conversation}/messages`, one, { content: ' CHAT-01 synthetic hello ' });
    assert.equal(sent.status, 201);
    created.messages.push(sent.body.data.id);
    assert.equal(sent.body.data.status, 'SENT');
    assert.equal(sent.body.data.content, 'CHAT-01 synthetic hello');
    const parallel = await Promise.all([
        request('POST', `/chat/conversations/${created.conversation}/messages`, one, { content: 'parallel A' }),
        request('POST', `/chat/conversations/${created.conversation}/messages`, one, { content: 'parallel B' }),
    ]);
    for (const result of parallel) {
        assert.equal(result.status, 201);
        created.messages.push(result.body.data.id);
    }
    const conversation = await Conversation.findByPk(created.conversation);
    assert.equal(conversation.user_one_id === two.id ? conversation.user_one_unread : conversation.user_two_unread, 3);
    assert.ok(['parallel A', 'parallel B'].includes(conversation.last_message_text));
    const history = await request('GET', `/chat/conversations/${created.conversation}/messages?page=1&limit=10`, two);
    assert.equal(history.status, 200);
    assert.equal(history.body.data.messages.length, 3);
    assert.equal((await request('GET', '/chat/conversations', two)).body.data.length >= 1, true);

    await assert.rejects(markDeliveredService(one.id, created.messages[0]), { statusCode: 403 });
    assert.equal(await markDeliveredService(two.id, created.messages[0]), true);
    assert.equal((await Message.findByPk(created.messages[0])).status, 'DELIVERED');
    await markSeenService(two.id, created.conversation);
    assert.equal((await Message.findByPk(created.messages[0])).status, 'SEEN');
    const seenConversation = await Conversation.findByPk(created.conversation);
    assert.equal(seenConversation.user_one_id === two.id ? seenConversation.user_one_unread : seenConversation.user_two_unread, 0);

    assert.equal((await request('POST', '/friends/block', one, { targetUserId: two.id })).status, 200);
    assert.equal((await request('POST', `/chat/conversations/${created.conversation}/messages`, two, { content: 'blocked' })).status, 403);
    assert.equal((await request('GET', `/chat/conversations/${created.conversation}/messages`, two)).status, 403);
    assert.ok(!(await request('GET', '/chat/conversations', two)).body.data.some(item => item.id === created.conversation));
    assert.equal(await Message.count({ where: { id: created.messages[0] } }), 1);
    assert.equal((await request('POST', '/friends/unblock', one, { targetUserId: two.id })).status, 200);
    created.friendships.pop();
    const restored = await Friendship.create({
        user_one: one.id < two.id ? one.id : two.id,
        user_two: one.id < two.id ? two.id : one.id,
        sender_id: one.id, receiver_id: two.id, status: 'PENDING',
    });
    created.friendships.push(restored.id);
    assert.equal((await request('PATCH', `/friends/request/${restored.id}/accept`, two)).status, 200);
    assert.equal((await request('GET', `/chat/conversations/${created.conversation}/messages`, two)).body.data.messages.length, 3);
    console.log('CHAT-01 isolated HTTP conversation, message, authorization, acknowledgment and preservation checks passed');
}

main().catch(error => {
    console.error(`CHAT-01 live check failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    try {
        for (const id of created.messages) assert.equal(await Message.destroy({ where: { id } }), 1);
        if (created.conversation) assert.equal(await Conversation.destroy({ where: { id: created.conversation } }), 1);
        for (const id of created.friendships) assert.equal(await Friendship.destroy({ where: { id } }), 1);
        for (const id of created.users) assert.equal(await User.destroy({ where: { id } }), 1);
        if (created.college) assert.equal(await College.destroy({ where: { id: created.college } }), 1);
        console.log('CHAT-01 exact-ID fixture cleanup passed');
    } catch (error) {
        console.error(`CHAT-01 exact-ID cleanup failed: ${error.name}: ${error.message}`);
        process.exitCode = 1;
    } finally {
        if (server) {
            server.closeAllConnections();
            await new Promise(resolve => server.close(resolve));
        }
        await sequelize.close();
    }
});
