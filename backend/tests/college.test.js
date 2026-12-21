const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { loadIsolatedApp } = require('./helpers/isolatedApp');
const { signupSchema } = require('../validations/auth.validation');

const me = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const friend = '33333333-3333-4333-8333-333333333333';
let isolated;
let server;
let base;
let original;
let discoveryQuery;

before(async () => {
    isolated = loadIsolatedApp();
    const { User, College, Friendship } = isolated.models;
    original = {
        userByPk: User.findByPk, userAll: User.findAll, userOne: User.findOne,
        collegeAll: College.findAll, friendshipAll: Friendship.findAll,
        friendshipOne: Friendship.findOne,
    };
    User.findByPk = async (id) => ({ id, role: 'USER', college_id: 'my-college', is_active: true });
    College.findAll = async ({ attributes, limit }) => {
        assert.deepEqual(attributes, ['id', 'name', 'state_name', 'district_name', 'institution_category']);
        assert.equal(limit, 21);
        return [{ id: other, name: 'Synthetic College', state_name: 'Delhi',
            district_name: 'West', institution_category: 'colleges' }];
    };
    Friendship.findAll = async ({ attributes, where }) => {
        assert.deepEqual(attributes, ['user_one', 'user_two']);
        assert.equal(where.status, 'ACCEPTED');
        return [{ user_one: me, user_two: friend }];
    };
    Friendship.findOne = async () => null;
    User.findAll = async (query) => {
        discoveryQuery = query;
        return [{ id: other, full_name: 'Other Student', branch: 'CSE', avatar_key: 'default' }];
    };
    User.findOne = async ({ where }) => where.id === other && where.college_id === 'my-college' && where.is_active ?
        { id: other, full_name: 'Other Student' } : null;
    server = await new Promise((resolve) => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
    const { User, College, Friendship } = isolated.models;
    User.findByPk = original.userByPk;
    User.findAll = original.userAll;
    User.findOne = original.userOne;
    College.findAll = original.collegeAll;
    Friendship.findAll = original.friendshipAll;
    Friendship.findOne = original.friendshipOne;
    isolated.cleanup();
});

async function request(path, authenticated = false) {
    const response = await fetch(`${base}${path}`, { headers: authenticated ?
        { Cookie: `access_token=${jwt.sign({ id: me }, isolated.env.JWT_SECRET)}` } : {} });
    return { status: response.status, body: await response.json() };
}

test('public college search is bounded and returns only directory fields', async () => {
    const result = await request('/colleges?q=Synthetic');
    assert.equal(result.status, 200);
    assert.equal(result.body.data.items[0].name, 'Synthetic College');
    assert.equal(result.body.data.hasMore, false);
    assert.equal((await request('/colleges')).status, 400);
    assert.equal((await request('/colleges?q=a')).status, 400);
    assert.equal((await request('/colleges?q=a&limit=31')).status, 400);
    assert.equal((await request('/colleges?q=Synthetic&cursor=null')).status, 400);
    assert.equal((await request('/colleges?q=Synthetic&cursor=')).status, 400);
});

test('college cursor accepts Unicode names and rejects tampering', () => {
    const { parseSearch } = require('../services/college.service');
    assert.equal(parseSearch({ q: 'Delhi' }).cursor, null);
    const pair = ["Université d'Études, दिल्ली", other];
    const cursor = Buffer.from(JSON.stringify(pair), 'utf8').toString('base64url');
    assert.deepEqual(parseSearch({ q: 'Delhi', cursor }).cursor, pair);
    assert.throws(() => parseSearch({ q: 'Delhi', cursor: 'not-base64' }), /Invalid college search cursor/);
});

test('discovery uses authenticated college, excludes accepted friends and validates paging', async () => {
    assert.equal((await request('/college-people')).status, 401);
    const result = await request('/college-people?limit=11&offset=10', true);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.data.map((user) => user.id), [other]);
    assert.deepEqual(discoveryQuery.attributes, ['id', 'full_name', 'branch', 'avatar_key']);
    assert.equal(discoveryQuery.where.college_id, 'my-college');
    assert.equal(discoveryQuery.where.is_active, true);
    assert.equal(discoveryQuery.where.id[Op.ne], me);
    assert.deepEqual(discoveryQuery.where.id[Op.notIn], [friend]);
    assert.equal(discoveryQuery.limit, 11);
    assert.equal(discoveryQuery.offset, 10);
    assert.equal((await request('/college-people?limit=52', true)).status, 400);
    assert.equal((await request('/college-people?offset=-1', true)).status, 400);
});

test('profile lookup rejects malformed IDs and excludes inactive users', async () => {
    assert.equal((await request('/college-people/not-a-uuid', true)).status, 400);
    const result = await request(`/college-people/${other}`, true);
    assert.equal(result.status, 200);
    assert.equal(result.body.data.user.id, other);
    assert.equal(result.body.data.connectionStatus, 'NONE');
});

test('signup requires an existing-college identifier and rejects typed names', () => {
    const payload = { full_name: 'Synthetic Student', email: 'student@example.invalid',
        password: 'synthetic-password', confirm_password: 'synthetic-password',
        start_date: 2022, end_date: 2026, branch: 'CSE', stream: 'Engineering',
        college_id: other };
    assert.equal(signupSchema.validate(payload).error, undefined);
    assert.ok(signupSchema.validate({ ...payload, college_id: 'invalid' }).error);
    assert.ok(signupSchema.validate({ ...payload, college_id: undefined }).error);
    assert.ok(signupSchema.validate({ ...payload, college_name: 'Unlisted' }).error);
});
