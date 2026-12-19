// Opt-in BASE-03 smoke test. Run only with an explicitly approved local runtime target.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { sequelize } = require('../../config/db');
const { env } = require('../../config/env');
const { verifyConnectedTarget } = require('../../migrations/runner');

const origin = 'http://localhost:5173';
const api = 'http://127.0.0.1:5000/api';

async function request(path, options = {}) {
    const response = await fetch(`${api}${path}`, {
        ...options,
        headers: { Origin: origin, ...(options.headers || {}) },
        signal: AbortSignal.timeout(10000),
    });
    const body = response.headers.get('content-type')?.includes('application/json')
        ? await response.json() : null;
    return { response, body };
}

async function main() {
    assert.equal(env.ISOLATED_RUNTIME_CONFIRM, 'I_AUTHORIZE_ISOLATED_RUNTIME');
    assert.equal(env.DB_NAME, env.ISOLATED_RUNTIME_DB_NAME);
    assert.equal(env.DB_NAME, 'interviewlog_migration_test');
    assert.equal(env.DB_HOST, '127.0.0.1');
    assert.equal(Number(env.DB_PORT), 55432);
    assert.equal(env.DB_USER, 'interviewlog_test_user');
    await verifyConnectedTarget(sequelize, {
        name: env.ISOLATED_RUNTIME_DB_NAME, user: env.DB_USER,
        host: env.DB_HOST, port: Number(env.DB_PORT),
    });

    const results = [];
    const mismatches = [];
    const check = (name, actual, expected) => {
        results.push(`${name}: ${actual}${actual === expected ? '' : ` (expected ${expected})`}`);
        if (actual !== expected) mismatches.push(name);
    };
    let result = await request('/no-such-route');
    check('unknown API route', result.response.status, 404);
    result = await request('/auth/me');
    check('missing access token', result.response.status, 401);
    check('missing-token code', result.body?.errorCode, 'NO_ACCESS_TOKEN');
    result = await request('/auth/me', { headers: { Cookie: 'access_token=malformed' } });
    check('malformed access token', result.response.status, 401);
    check('invalid-token code', result.body?.errorCode, 'INVALID_TOKEN');
    result = await request('/admin/users');
    check('anonymous admin access', result.response.status, 401);
    result = await request('/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'invalid', password: '' }),
    });
    check('invalid login validation', result.response.status, 400);

    const suffix = crypto.randomUUID().slice(0, 12);
    const email = `base03-${suffix}@example.invalid`;
    const college = `BASE03 College ${suffix}`;
    const password = crypto.randomBytes(20).toString('hex');
    result = await request('/auth/signup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            full_name: 'BASE03 Synthetic User', email, password,
            confirm_password: password, start_date: 2022, end_date: 2026,
            branch: 'CSE', stream: 'Engineering', college_name: college,
            avatar_type: 'PRESET', avatar_key: 'default',
        }),
    });
    check('real signup', result.response.status, 201);
    console.log(`Synthetic signup retained: email=${email}, college=${college}`);
    result = await request('/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    check('real login', result.response.status, 200);
    const cookies = result.response.headers.getSetCookie().map((value) => value.split(';')[0]);
    assert.ok(cookies.some((value) => value.startsWith('access_token=')));
    assert.ok(cookies.some((value) => value.startsWith('refresh_token=')));
    const headers = { Cookie: cookies.join('; ') };
    result = await request('/auth/me', { headers });
    check('authenticated session', result.response.status, 200);
    assert.equal(result.body?.data?.email, email);
    assert.ok(!JSON.stringify(result.body).includes('refresh_token'));
    assert.ok(!JSON.stringify(result.body).includes('password'));
    const userId = result.body.data.id;
    result = await request('/user/me', { headers });
    check('profile read', result.response.status, 200);
    result = await request('/user/me/stats', { headers });
    check('profile statistics', result.response.status, 200);
    result = await request('/college-people/', { headers });
    check('college people read', result.response.status, 200);
    result = await request('/interview-experiences/', { headers });
    check('own interview list', result.response.status, 200);
    result = await request('/interview-experiences/college', { headers });
    check('college interview list', result.response.status, 200);
    result = await request('/friends/', { headers });
    check('friends list', result.response.status, 200);
    result = await request('/admin/users', { headers });
    check('ordinary user denied admin access', result.response.status, 403);
    check('CORS origin', result.response.headers.get('access-control-allow-origin'), origin);

    console.log(results.join('\n'));
    console.log(`Synthetic fixture retained for review: user=${userId}, email=${email}, college=${college}`);
    if (mismatches.length) throw new Error(`Unexpected smoke results: ${mismatches.join(', ')}`);
}

main().catch((error) => {
    console.error(`Runtime smoke failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    await sequelize.close();
});
