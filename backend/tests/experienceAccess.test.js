const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

let isolated;
let server;
let baseUrl;
const sameCollege = 'college-one';
const ids = {
    aApproved: '00000000-0000-4000-8000-000000000001',
    aPending: '00000000-0000-4000-8000-000000000002',
    aRejected: '00000000-0000-4000-8000-000000000003',
    bApproved: '00000000-0000-4000-8000-000000000004',
    bPending: '00000000-0000-4000-8000-000000000005',
    bRejected: '00000000-0000-4000-8000-000000000006',
};
const records = [
    { id: ids.aApproved, user_id: 'a', college_id: sameCollege, status: 'APPROVED', createdAt: new Date('2026-03-03') },
    { id: ids.aPending, user_id: 'a', college_id: sameCollege, status: 'PENDING', createdAt: new Date('2026-03-02') },
    { id: ids.aRejected, user_id: 'a', college_id: sameCollege, status: 'REJECTED', createdAt: new Date('2026-03-01') },
    { id: ids.bApproved, user_id: 'b', college_id: sameCollege, status: 'APPROVED', createdAt: new Date('2026-02-28') },
    { id: ids.bPending, user_id: 'b', college_id: sameCollege, status: 'PENDING', createdAt: new Date('2026-02-27') },
    { id: ids.bRejected, user_id: 'b', college_id: sameCollege, status: 'REJECTED', createdAt: new Date('2026-02-26') },
];

before(async () => {
    isolated = loadIsolatedApp();
    server = await new Promise((resolve, reject) => {
        const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
        listener.once('error', reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
    }
    isolated?.cleanup();
});

function auth(id = 'a') {
    return { cookie: `access_token=${jwt.sign({ id }, isolated.env.JWT_SECRET)}` };
}

async function request(path, options = {}) {
    const response = await fetch(`${baseUrl}${path}`, options);
    return { status: response.status, body: await response.json() };
}

async function withModels(stubs, action) {
    const { User, Interview } = isolated.models;
    const originals = {};
    for (const [name, value] of Object.entries(stubs)) {
        const [modelName, method] = name.split('.');
        const model = modelName === 'User' ? User : Interview;
        originals[name] = model[method];
        model[method] = value;
    }
    try { await action(); }
    finally {
        for (const [name, value] of Object.entries(originals)) {
            const [modelName, method] = name.split('.');
            (modelName === 'User' ? User : Interview)[method] = value;
        }
    }
}

function user(id) {
    return { id, college_id: sameCollege, role: id === 'admin' ? 'ADMIN' : 'USER', is_active: true };
}

test('EXP-TEST-01/02/03/04/05 college discovery uses approved-only query with pagination and ignores status override', async () => {
    const queries = [];
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findAll': async (options) => {
            queries.push(options);
            return records.filter((item) => item.college_id === options.where.college_id &&
                item.status === options.where.status).slice(0, options.limit);
        },
    }, async () => {
        const result = await request('/api/interview-experiences/college?status=PENDING&limit=1', { headers: auth('a') });
        assert.equal(result.status, 200);
        assert.deepEqual(result.body.data.experiences.map((item) => item.id), [ids.aApproved]);
        assert.equal(result.body.data.pagination.hasNextPage, true);
        assert.ok(result.body.data.pagination.nextCursor);
    });
    assert.equal(queries[0].where.status, 'APPROVED');
    assert.equal(queries[0].where.college_id, sameCollege);
    assert.equal(queries[0].limit, 2);
});

test('EXP-TEST-06/07 direct college detail requires approved status and same college', async () => {
    const queries = [];
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findOne': async ({ where }) => {
            queries.push(where);
            return records.find((item) => item.id === where.id && item.college_id === where.college_id && item.status === where.status) || null;
        },
    }, async () => {
        const allowed = await request(`/api/interview-experiences/college/${ids.bApproved}`, { headers: auth('a') });
        assert.equal(allowed.status, 200);
        const denied = await request(`/api/interview-experiences/college/${ids.bPending}`, { headers: auth('a') });
        assert.equal(denied.status, 404);
    });
    assert.ok(queries.every((where) => where.status === 'APPROVED' && where.college_id === sameCollege));
});

test('EXP-TEST-16 malformed interview IDs are rejected before model access', async () => {
    let modelCalls = 0;
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findOne': async () => { modelCalls++; return null; },
        'Interview.update': async () => { modelCalls++; return [0, []]; },
    }, async () => {
        for (const path of [
            '/api/interview-experiences/college/not-a-uuid',
            '/api/interview-experiences/not-a-uuid',
            '/api/admin/interviews/not-a-uuid/approve',
        ]) {
            const method = path.endsWith('/approve') ? 'PATCH' : 'GET';
            const result = await request(path, { method, headers: auth(path.includes('/admin/') ? 'admin' : 'a') });
            assert.equal(result.status, 400);
            assert.equal(result.body.errorCode, 'INVALID_INTERVIEW_ID');
        }
    });
    assert.equal(modelCalls, 0);
});

test('EXP-TEST-08 owner sees personal pending and rejected records', async () => {
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findAll': async ({ where }) => records.filter((item) => item.user_id === where.user_id),
    }, async () => {
        const result = await request('/api/interview-experiences/', { headers: auth('a') });
        assert.equal(result.status, 200);
        assert.deepEqual(result.body.data.map((item) => item.status), ['APPROVED', 'PENDING', 'REJECTED']);
    });
});

test('EXP-TEST-09/10/11/12 other-user writes fail and ordinary status/owner assignment is rejected', async () => {
    let mutated = 0;
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findOne': async ({ where }) => records.find((item) => item.id === where.id && item.user_id === where.user_id) || null,
        'Interview.update': async (_changes, { where }) => {
            if (records.some((item) => item.id === where.id && item.user_id === where.user_id)) mutated++;
            return [0, []];
        },
        'Interview.create': async () => { mutated++; },
    }, async () => {
        const headers = { ...auth('a'), 'Content-Type': 'application/json' };
        assert.equal((await request(`/api/interview-experiences/${ids.bApproved}`, { method: 'DELETE', headers })).status, 404);
        assert.equal((await request(`/api/interview-experiences/${ids.bApproved}`, { method: 'PATCH', headers, body: JSON.stringify({ title: 'Changed title' }) })).status, 404);
        assert.equal((await request(`/api/interview-experiences/${ids.aApproved}`, { method: 'PATCH', headers, body: JSON.stringify({ status: 'APPROVED' }) })).status, 400);
        assert.equal((await request(`/api/interview-experiences/${ids.aApproved}`, { method: 'PATCH', headers, body: JSON.stringify({ user_id: 'a' }) })).status, 400);
        assert.equal((await request('/api/interview-experiences/', { method: 'POST', headers, body: JSON.stringify({ status: 'APPROVED' }) })).status, 400);
    });
    assert.equal(mutated, 0);
});

test('EXP-TEST-12 owner content edit returns approved and rejected records to pending without changing ownership', async () => {
    const changed = [];
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.update': async (values, { where, returning }) => {
            changed.push({ values, where, returning });
            return [1, [{ id: where.id, user_id: where.user_id, ...values }]];
        },
    }, async () => {
        const headers = { ...auth('a'), 'Content-Type': 'application/json' };
        for (const id of [ids.aApproved, ids.aRejected]) {
            const result = await request(`/api/interview-experiences/${id}`, {
                method: 'PATCH', headers, body: JSON.stringify({ title: 'Revised content' }),
            });
            assert.equal(result.status, 200);
            assert.equal(result.body.data.status, 'PENDING');
            assert.equal(result.body.data.rejection_reason, null);
        }
    });
    assert.ok(changed.every(({ values, where, returning }) =>
        values.status === 'PENDING' && values.rejection_reason === null &&
        where.user_id === 'a' && returning === true));
});

test('EXP-TEST-13/14/15 admin moderation is backend-only and owner statistics remain separate', async () => {
    const pending = { id: ids.bPending, status: 'PENDING' };
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.findAll': async ({ where }) => records.filter((item) => item.status === where.status),
        'Interview.update': async (values, { where }) => {
            if (where.id !== pending.id || where.status !== pending.status) return [0, []];
            Object.assign(pending, values);
            return [1, [pending]];
        },
        'Interview.findByPk': async () => pending,
    }, async () => {
        assert.equal((await request('/api/admin/interviews/pending', { headers: auth('a') })).status, 403);
        assert.equal((await request('/api/admin/interviews/pending')).status, 401);
        const admin = await request('/api/admin/interviews/pending', { headers: auth('admin') });
        assert.equal(admin.status, 200);
        assert.ok(admin.body.data.experiences.every((item) => item.status === 'PENDING'));
        assert.equal((await request(`/api/admin/interviews/${ids.bPending}/approve`, {
            method: 'PATCH', headers: auth('admin'),
        })).status, 200);
        assert.equal(pending.status, 'APPROVED');
        assert.equal((await request(`/api/admin/interviews/${ids.bPending}/approve`, {
            method: 'PATCH', headers: auth('admin'),
        })).status, 400);
    });
});

test('EXP-02 rejection requires a supported moderation reason before any write', async () => {
    let writes = 0;
    await withModels({
        'User.findByPk': async (id) => user(id),
        'Interview.update': async () => { writes++; return [0, []]; },
    }, async () => {
        for (const body of [{}, { reason: 'Other' }]) {
            const result = await request(`/api/admin/interviews/${ids.aPending}/reject`, {
                method: 'PATCH',
                headers: { ...auth('admin'), 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            assert.equal(result.status, 400);
        }
    });
    assert.equal(writes, 0);
});
