const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const one = '11111111-1111-4111-8111-111111111111'
const two = '22222222-2222-4222-8222-222222222222'
const three = '33333333-3333-4333-8333-333333333333'
const pair = (a, b) => a < b ? { user_one: a, user_two: b } : { user_one: b, user_two: a }

function service({ user = {}, friendship = {} } = {}) {
    const models = {
        User: { findByPk: async () => ({ is_active: true }), count: async () => 2, findOne: async () => ({ id: two }), ...user },
        Friendship: { findOne: async () => null, findByPk: async () => null, create: async () => ({}), update: async () => [1], destroy: async () => 1, ...friendship },
    }
    const module = { exports: {} }
    const source = fs.readFileSync(path.join(__dirname, '../services/friendship.service.js'), 'utf8')
    vm.runInNewContext(source, { module, exports: module.exports, console, require(id) {
        if (id === 'sequelize') return { Op: { or: Symbol('or') }, UniqueConstraintError: class extends Error {} }
        if (id === '../models') return models
        if (id === '../utils/friendship.util') return { normalizeUserPair: pair }
        throw new Error(`Unexpected import ${id}`)
    } })
    return module.exports
}

test('status uses exact canonical pair and active target', async () => {
    let where
    const api = service({ friendship: { findOne: async (query) => { where = query.where; return { status: 'PENDING' } } } })
    assert.equal(await api.getFriendshipStatusService(two, one), 'PENDING')
    assert.deepEqual({ ...where }, pair(one, two))
    assert.equal(await service().getFriendshipStatusService(one, two), 'NO_RELATION')
})

test('only receiver can accept and update is conditional', async () => {
    const pending = { id: 'request', status: 'PENDING', receiver_id: two }
    let update
    const api = service({ friendship: { findByPk: async () => pending, update: async (...args) => { update = args; return [1] } } })
    await assert.rejects(api.acceptFriendRequestService(three, 'request'), { statusCode: 403 })
    await api.acceptFriendRequestService(two, 'request')
    assert.equal(update[1].where.receiver_id, two)
    assert.equal(update[1].where.status, 'PENDING')
})

test('sender cancel and accepted removal use conditional deletes', async () => {
    const deletes = []
    const api = service({ friendship: {
        findByPk: async () => ({ status: 'PENDING', sender_id: one }),
        findOne: async () => ({ id: 'friendship' }),
        destroy: async (options) => { deletes.push(options.where); return 1 },
    } })
    await assert.rejects(api.cancelSentFriendRequestService(two, 'request'), { statusCode: 403 })
    await api.cancelSentFriendRequestService(one, 'request')
    await api.unfriendService(one, two)
    assert.equal(deletes[0].sender_id, one)
    assert.equal(deletes[1].status, 'ACCEPTED')
})

test('another user cannot take ownership of a block', async () => {
    const api = service({ friendship: { findOne: async () => ({ status: 'BLOCKED', blocked_by: two }) } })
    await assert.rejects(api.blockUserService(one, two), { statusCode: 403 })
    await assert.rejects(api.unblockUserService(one, two), { statusCode: 403 })
})

test('chat eligibility requires exact accepted pair and two active users', async () => {
    const api = service({ friendship: { findOne: async ({ where }) => where.status === 'ACCEPTED' ? {} : null } })
    assert.equal(await api.hasAcceptedFriendshipService(one, two), true)
    assert.equal(await api.hasAcceptedFriendshipService(one, one), false)
    const inactive = service({ user: { count: async () => 1 }, friendship: { findOne: async () => ({}) } })
    assert.equal(await inactive.hasAcceptedFriendshipService(one, two), false)
})

test('request stores canonical pair with original sender and receiver', async () => {
    let created
    const api = service({ friendship: { create: async (values) => { created = values } } })
    await api.sendFriendRequestService(two, one)
    assert.equal(created.user_one, one)
    assert.equal(created.user_two, two)
    assert.equal(created.sender_id, two)
    assert.equal(created.receiver_id, one)
})

test('duplicate, accepted and blocked relationships reject new requests', async () => {
    for (const [status, code] of [['PENDING', 400], ['ACCEPTED', 400], ['BLOCKED', 403]]) {
        const api = service({ friendship: { findOne: async () => ({ status }) } })
        await assert.rejects(api.sendFriendRequestService(one, two), { statusCode: code })
    }
})

test('friend detail controller forwards route id', async () => {
    let received
    const module = { exports: {} }
    const source = fs.readFileSync(path.join(__dirname, '../controllers/friendship.controller.js'), 'utf8')
    vm.runInNewContext(source, { module, exports: module.exports, require(id) {
        if (id === '../utils/response.utils') return { successResponse: (res, code, message, data) => { res.code = code; res.data = data } }
        if (id === '../services/friendship.service') return { getFriendService: async (...args) => { received = args; return { id: two } } }
        throw new Error(`Unexpected import ${id}`)
    } })
    const response = {}
    await module.exports.getFriend({ user: { id: one }, params: { id: two } }, response, error => { throw error })
    assert.deepEqual([...received], [one, two])
    assert.equal(response.code, 200)
})

test('friend list and detail select only public display fields', async () => {
    const queries = []
    const api = service({ friendship: {
        findAll: async (query) => { queries.push(query); return [] },
        findOne: async (query) => { queries.push(query); return null },
    } })
    assert.equal((await api.getFriendsListService(one)).length, 0)
    assert.equal(await api.getFriendService(one, two), null)
    assert.equal(queries.length, 2)
    for (const query of queries) {
        assert.equal(query.include.length, 2)
        for (const association of query.include) {
            assert.deepEqual([...association.attributes], ['id', 'full_name', 'avatar_key'])
        }
    }
})
