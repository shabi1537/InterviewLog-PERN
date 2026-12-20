// Opt-in two-client WebSocket workflow on the approved isolated PostgreSQL target.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { createServer } = require('node:http');
const { io: clientIo } = require('../../../frontend/node_modules/socket.io-client');
const { env } = require('../../config/env');
const { sequelize } = require('../../config/db');
const { College, User, Friendship, Conversation, Message } = require('../../models');
const { generateAccessToken } = require('../../utils/jwt.util');
const { verifyConnectedTarget } = require('../../migrations/runner');
const { attachChatSocket } = require('../../socket/chat.socket');

const created = { college: null, users: [], friendship: null, conversation: null, messages: [] };
const sockets = [];
let server;
let socketServer;
let base;

function event(socket, name) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { socket.off(name, handler); reject(new Error(`Timed out waiting for ${name}`)); }, 7000);
        const handler = value => { clearTimeout(timer); resolve(value); };
        socket.once(name, handler);
    });
}

function connect(user, origin = 'http://localhost:5173') {
    const socket = clientIo(base, {
        transports: ['websocket'], forceNew: true, reconnection: false,
        extraHeaders: { Origin: origin, ...(user && { Cookie: `access_token=${generateAccessToken({ id: user.id })}` }) },
    });
    sockets.push(socket);
    return socket;
}

function ack(socket, name, payload) {
    return new Promise((resolve, reject) => socket.timeout(7000).emit(name, payload,
        (error, reply) => error ? reject(error) : resolve(reply)));
}

async function request(method, route, user, body) {
    const response = await fetch(`${base}/api${route}`, {
        method,
        headers: {
            Cookie: `access_token=${generateAccessToken({ id: user.id })}`,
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
    server = createServer(app);
    socketServer = attachChatSocket(server, ['http://localhost:5173', 'http://localhost:5174']);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;

    const suffix = randomUUID().slice(0, 12);
    const college = await College.create({ name: `CHAT-02 ${suffix}` });
    created.college = college.id;
    const users = [];
    for (const name of ['one', 'two', 'outsider']) {
        const user = await User.create({
            full_name: `CHAT-02 ${name}`, email: `chat02-${name}-${suffix}@example.invalid`,
            password: 'SYNTHETIC_NO_LOGIN_HASH', start_date: '2022', end_date: '2026',
            branch: 'CSE', stream: 'Engineering', college_id: college.id,
        });
        users.push(user);
        created.users.push(user.id);
    }
    const [one, two, outsider] = users;
    const relation = await Friendship.create({
        user_one: one.id < two.id ? one.id : two.id,
        user_two: one.id < two.id ? two.id : one.id,
        sender_id: one.id, receiver_id: two.id, status: 'ACCEPTED',
    });
    created.friendship = relation.id;

    const unauthenticated = connect(null);
    await event(unauthenticated, 'connect_error');
    assert.equal(unauthenticated.connected, false);
    const wrongOrigin = connect(one, 'http://untrusted.invalid');
    await event(wrongOrigin, 'connect_error');
    assert.equal(wrongOrigin.connected, false);
    const a = connect(one);
    const b = connect(two);
    const c = connect(outsider);
    await Promise.all([event(a, 'connect'), event(b, 'connect'), event(c, 'connect')]);
    assert.equal(a.io.engine.transport.name, 'websocket');
    assert.equal(b.io.engine.transport.name, 'websocket');
    const expiring = clientIo(base, {
        transports: ['websocket'], forceNew: true, reconnection: false,
        extraHeaders: { Origin: 'http://localhost:5173',
            Cookie: `access_token=${jwt.sign({ id: one.id }, env.JWT_SECRET, { expiresIn: '3s' })}` },
    });
    sockets.push(expiring);
    await event(expiring, 'connect');
    await event(expiring, 'session:expired');
    assert.equal(expiring.connected, false);

    const opened = await request('POST', '/chat/conversations', one, { targetUserId: two.id });
    assert.equal(opened.status, 200);
    const conversationId = opened.body.data.id;
    created.conversation = conversationId;
    const forbidden = await ack(c, 'message:send', {
        conversationId, content: 'forged', clientMessageId: randomUUID(), senderId: one.id,
    });
    assert.equal(forbidden.ok, false);

    const firstId = randomUUID();
    const incoming = event(b, 'message:new');
    const sent = await ack(a, 'message:send', { conversationId, content: 'Live hello', clientMessageId: firstId });
    assert.equal(sent.ok, true);
    assert.equal(sent.created, true);
    created.messages.push(sent.message.id);
    assert.equal((await incoming).id, sent.message.id);
    assert.equal((await Message.findByPk(sent.message.id)).status, 'SENT');
    const deliveredEvent = event(a, 'message:status');
    assert.equal((await ack(b, 'message:delivered', { messageId: sent.message.id })).ok, true);
    assert.equal((await deliveredEvent).status, 'DELIVERED');
    assert.equal((await Message.findByPk(sent.message.id)).status, 'DELIVERED');

    const duplicate = await ack(a, 'message:send', { conversationId, content: 'Live hello', clientMessageId: firstId });
    assert.equal(duplicate.ok, true);
    assert.equal(duplicate.created, false);
    assert.equal(duplicate.message.id, sent.message.id);
    const conflicting = await ack(a, 'message:send', { conversationId, content: 'different', clientMessageId: firstId });
    assert.equal(conflicting.ok, false);
    assert.equal((await request('POST', `/chat/conversations/${conversationId}/messages`, one,
        { content: 'Live hello', clientMessageId: firstId })).status, 200);
    assert.equal(await Message.count({ where: { id: sent.message.id } }), 1);

    const restIncoming = event(b, 'message:new');
    const restSent = await request('POST', `/chat/conversations/${conversationId}/messages`, one,
        { content: 'REST message', clientMessageId: randomUUID() });
    assert.equal(restSent.status, 201);
    created.messages.push(restSent.body.data.id);
    assert.equal((await restIncoming).id, restSent.body.data.id);

    const readEvent = event(a, 'conversation:seen');
    assert.equal((await ack(b, 'message:seen', { conversationId, upToMessageId: sent.message.id })).ok, true);
    await readEvent;
    assert.equal((await Message.findByPk(sent.message.id)).status, 'SEEN');
    const afterRead = await Conversation.findByPk(conversationId);
    assert.equal(afterRead.user_one_id === two.id ? afterRead.user_one_unread : afterRead.user_two_unread, 1);
    const lastReadEvent = event(a, 'conversation:seen');
    assert.equal((await ack(b, 'message:seen', { conversationId, upToMessageId: restSent.body.data.id })).ok, true);
    await lastReadEvent;
    const fullyRead = await Conversation.findByPk(conversationId);
    assert.equal(fullyRead.user_one_id === two.id ? fullyRead.user_one_unread : fullyRead.user_two_unread, 0);

    const replyEvent = event(a, 'message:new');
    const reply = await ack(b, 'message:send', { conversationId, content: 'Live reply', clientMessageId: randomUUID() });
    assert.equal(reply.ok, true);
    created.messages.push(reply.message.id);
    assert.equal((await replyEvent).id, reply.message.id);
    b.disconnect();
    b.connect();
    await event(b, 'connect');
    const history = await request('GET', `/chat/conversations/${conversationId}/messages`, two);
    assert.equal(history.status, 200);
    assert.equal(history.body.data.messages.length, 3);

    const relationshipEvent = event(b, 'relationship:changed');
    assert.equal((await request('POST', '/friends/block', one, { targetUserId: two.id })).status, 200);
    await relationshipEvent;
    const blocked = await ack(b, 'message:send', { conversationId, content: 'blocked', clientMessageId: randomUUID() });
    assert.equal(blocked.ok, false);
    assert.equal(await Message.count({ where: { conversation_id: conversationId } }), 3);
    console.log('CHAT-02 real WebSocket, cookie auth, send/receive, acknowledgments, retry dedup, REST delivery, reconnect and block checks passed');
}

main().catch(error => {
    console.error(`CHAT-02 live check failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    for (const socket of sockets) socket.disconnect();
    try {
        for (const id of created.messages) assert.equal(await Message.destroy({ where: { id } }), 1);
        if (created.conversation) assert.equal(await Conversation.destroy({ where: { id: created.conversation } }), 1);
        if (created.friendship) assert.equal(await Friendship.destroy({ where: { id: created.friendship } }), 1);
        for (const id of created.users) assert.equal(await User.destroy({ where: { id } }), 1);
        if (created.college) assert.equal(await College.destroy({ where: { id: created.college } }), 1);
        console.log('CHAT-02 exact-ID fixture cleanup passed');
    } catch (error) {
        console.error(`CHAT-02 exact-ID cleanup failed: ${error.name}: ${error.message}`);
        process.exitCode = 1;
    } finally {
        if (socketServer) await new Promise(resolve => socketServer.close(resolve));
        await sequelize.close();
    }
});
