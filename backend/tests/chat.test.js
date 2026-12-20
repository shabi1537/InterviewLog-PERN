const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const one = '11111111-1111-4111-8111-111111111111';
const two = '22222222-2222-4222-8222-222222222222';
const outsider = '33333333-3333-4333-8333-333333333333';
const pair = (a, b) => a < b ? { user_one: a, user_two: b } : { user_one: b, user_two: a };

function harness({ eligible = true, conversation = {}, message = {}, transaction } = {}) {
    const calls = { created: [], incremented: [], updates: [] };
    const stored = {
        id: 'conversation', user_one_id: one, user_two_id: two, is_deleted: false,
        update: async values => { calls.updates.push(values); },
        ...conversation,
    };
    const models = {
        Conversation: {
            findByPk: async () => stored,
            findOne: async () => null,
            findAll: async () => [stored],
            create: async values => { calls.created.push(values); return { ...stored, ...values }; },
            increment: async (...args) => { calls.incremented.push(args); },
            update: async (...args) => { calls.updates.push(args); return [1]; },
        },
        Message: {
            create: async values => { calls.created.push(values); return { ...values, id: 'message', createdAt: new Date() }; },
            findByPk: async () => ({ id: 'message', conversation_id: 'conversation', sender_id: one }),
            update: async (...args) => { calls.updates.push(args); return [1]; },
            findAndCountAll: async () => ({ rows: [], count: 0 }),
            ...message,
        },
        User: { findByPk: async id => ({ id, full_name: 'Synthetic', avatar_key: 'default' }) },
        sequelize: { transaction: transaction || (async fn => fn({ LOCK: { UPDATE: 'UPDATE' } })) },
    };
    const module = { exports: {} };
    const source = fs.readFileSync(path.join(__dirname, '../services/chat.service.js'), 'utf8');
    vm.runInNewContext(source, { module, exports: module.exports, require(id) {
        if (id === 'sequelize') return { Op: { or: Symbol('or'), in: Symbol('in') }, UniqueConstraintError: class extends Error {} };
        if (id === '../models') return models;
        if (id === '../utils/friendship.util') return { normalizeUserPair: pair };
        if (id === './friendship.service') return { hasAcceptedFriendshipService: async () => eligible };
        throw new Error(`Unexpected import ${id}`);
    } });
    return { api: module.exports, models, calls, stored };
}

test('accepted reversed pairs create one canonical conversation', async () => {
    const { api, models, calls, stored } = harness();
    let existing = null;
    models.Conversation.findOne = async () => existing;
    models.Conversation.create = async values => { calls.created.push(values); existing = { ...stored, ...values }; return existing; };
    await api.getOrCreateConversationService(two, one);
    await api.getOrCreateConversationService(one, two);
    assert.equal(calls.created.length, 1);
    assert.deepEqual({ ...calls.created[0] }, { user_one_id: one, user_two_id: two });
});

test('pending or blocked relationships cannot create or send', async () => {
    const { api } = harness({ eligible: false });
    await assert.rejects(api.getOrCreateConversationService(one, two), { statusCode: 403 });
    await assert.rejects(api.sendMessageService(one, 'conversation', 'hello'), { statusCode: 403 });
});

test('outsider cannot read or send; blank and long messages are rejected', async () => {
    const { api } = harness();
    await assert.rejects(api.getMessagesService(outsider, 'conversation'), { statusCode: 404 });
    await assert.rejects(api.sendMessageService(outsider, 'conversation', 'hello'), { statusCode: 404 });
    await assert.rejects(api.sendMessageService(one, 'conversation', '   '), { statusCode: 400 });
    await assert.rejects(api.sendMessageService(one, 'conversation', 'x'.repeat(2001)), { statusCode: 400 });
});

test('send persists SENT message and atomically increments recipient unread', async () => {
    const { api, calls } = harness();
    const sent = await api.sendMessageService(one, 'conversation', ' hello ');
    assert.equal(sent.content, 'hello');
    assert.equal(sent.status, 'SENT');
    assert.equal(calls.incremented.length, 1);
    assert.equal(calls.incremented[0][0].user_two_unread, 1);
    assert.equal(calls.updates[0].last_message_text, 'hello');
});

test('delivery and read acknowledgments require recipient and do not regress status', async () => {
    const { api, calls } = harness();
    await assert.rejects(api.markDeliveredService(one, 'message'), { statusCode: 403 });
    assert.equal(await api.markDeliveredService(two, 'message'), true);
    assert.equal(calls.updates[0][0].status, 'DELIVERED');
    assert.equal(calls.updates[0][1].where.status, 'SENT');
    await api.markSeenService(two, 'conversation');
    assert.equal(calls.updates[1][0].status, 'SEEN');
    assert.equal(calls.updates[2][0].user_two_unread, 0);
});
