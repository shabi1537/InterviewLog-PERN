const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const PASSWORD_HASH = 'TEST_PASSWORD_HASH';
const REFRESH_TOKEN = 'TEST_REFRESH_TOKEN';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadSource(relativePath, dependencies, captured = []) {
    const module = { exports: {} };
    const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
    const log = (...values) => captured.push(values);
    vm.runInNewContext(source, {
        module,
        exports: module.exports,
        require(id) {
            assert.ok(Object.hasOwn(dependencies, id), `Unexpected import: ${id}`);
            return dependencies[id];
        },
        console: { log, warn: log, error: log },
    }, { filename: relativePath });
    return module.exports;
}

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(body) { this.body = plain(body); return this; },
    };
}

function collegeHarness(friendship = null) {
    const selected = [];
    const logs = [];
    const stored = {
        id: OTHER_USER_ID, full_name: 'Example Student', branch: 'CSE', stream: 'Engineering',
        start_date: '2022', end_date: '2026', avatar_key: 'default',
        email: 'private@example.invalid', role: 'USER', is_active: true,
        password: PASSWORD_HASH, refresh_token: REFRESH_TOKEN,
    };
    const User = {
        async findOne(options) {
            selected.push(options.attributes);
            return Object.fromEntries(options.attributes.map((key) => [key, stored[key]]));
        },
    };
    const service = loadSource('services/collegeUsers.service.js', {
        sequelize: { Op: { or: Symbol('or'), ne: Symbol('ne') } },
        '../models': { User, College: {}, Friendship: { async findOne() { return friendship; } } },
    }, logs);
    const controller = loadSource('controllers/collegeUsers.controller.js', {
        '../utils/response.utils': require('../utils/response.utils'),
        '../services/collegeUsers.service': service,
    });
    return { controller, selected, logs };
}

async function collegeResponse(friendship) {
    const { controller, selected, logs } = collegeHarness(friendship);
    const res = response();
    await controller.getSingleMyCollegeUser(
        { params: { id: OTHER_USER_ID }, user: { id: 'viewer', college_id: 'college' } },
        res,
        (error) => { throw error; },
    );
    return { body: res.body, code: res.code, selected, logs };
}

test('SEC-TEST-01 college detail cannot serialize password or refresh token', async () => {
    const result = await collegeResponse(null);
    assert.equal(result.code, 200);
    assert.ok(!('password' in result.body.data.user));
    assert.ok(!('refresh_token' in result.body.data.user));
    assert.ok(!JSON.stringify(result.body).includes(PASSWORD_HASH));
    assert.ok(!JSON.stringify(result.body).includes(REFRESH_TOKEN));
    assert.ok(!result.selected[0].includes('email'));
    assert.ok(!JSON.stringify(result.logs).includes(REFRESH_TOKEN));
});

test('SEC-TEST-02 college detail keeps display and relationship fields', async () => {
    const result = await collegeResponse({
        id: 'friendship', status: 'PENDING', sender_id: 'viewer', receiver_id: OTHER_USER_ID,
    });
    assert.equal(result.body.data.user.full_name, 'Example Student');
    for (const field of ['id', 'branch', 'stream', 'start_date', 'end_date', 'avatar_key']) {
        assert.ok(field in result.body.data.user, field);
    }
    assert.deepEqual(plain({ ...result.body.data, user: undefined }), {
        connectionStatus: 'PENDING', friendshipId: 'friendship',
        senderId: 'viewer', receiverId: OTHER_USER_ID, loggedInUserId: 'viewer',
    });
});

function updateHarness() {
    const updates = [];
    const stored = {
        id: 'viewer', full_name: 'Before', email: 'owner@example.invalid',
        branch: 'CSE', stream: 'Engineering', start_date: '2022', end_date: '2026',
        role: 'USER', college_id: 'college', is_active: true, avatar_type: 'PRESET',
        avatar_key: 'default', password: PASSWORD_HASH, refresh_token: REFRESH_TOKEN,
    };
    const model = {
        get() { return { ...stored }; },
        async update(fields) { updates.push(plain(fields)); Object.assign(stored, fields); },
    };
    const service = loadSource('services/user.service.js', {
        '../models': { User: { async findByPk() { return model; } }, College: {} },
        '../utils/password.utils': { hashPassword() {}, comparePassword() {} },
    });
    const controller = loadSource('controllers/user.controller.js', {
        '../utils/response.utils': require('../utils/response.utils'),
        '../utils/authCookies': { clearAuthCookies() {} },
        '../services/user.service': service,
    });
    return { controller, updates, stored };
}

test('SEC-TEST-03 profile update response excludes authentication secrets', async () => {
    const { controller } = updateHarness();
    const res = response();
    await controller.updateUserProfile({ user: { id: 'viewer' }, body: { full_name: 'After' } }, res, (error) => { throw error; });
    assert.equal(res.code, 200);
    assert.ok(!('password' in res.body.data));
    assert.ok(!('refresh_token' in res.body.data));
    assert.ok(!JSON.stringify(res.body).includes(PASSWORD_HASH));
    assert.ok(!JSON.stringify(res.body).includes(REFRESH_TOKEN));
});

test('SEC-TEST-04 profile update persists allowed fields and keeps safe fields', async () => {
    const { controller, updates, stored } = updateHarness();
    const res = response();
    await controller.updateUserProfile({
        user: { id: 'viewer' },
        body: { full_name: 'After', avatar_key: 'avatar_1.png', role: 'ADMIN' },
    }, res, (error) => { throw error; });
    assert.deepEqual(updates, [{ full_name: 'After', avatar_key: 'avatar_1.png', avatar_type: 'PRESET' }]);
    assert.equal(stored.full_name, 'After');
    assert.equal(res.body.data.full_name, 'After');
    assert.equal(res.body.data.email, 'owner@example.invalid');
    assert.equal(res.body.data.role, 'USER');
    assert.equal(res.body.data.avatar_key, 'avatar_1.png');
});

test('SEC-TEST-05 authentication keeps internal password and refresh-token access', async () => {
    const queries = [];
    const comparisons = [];
    const user = {
        id: 'viewer', role: 'USER', email: 'owner@example.invalid', password: PASSWORD_HASH,
        refresh_token: REFRESH_TOKEN, is_active: true, async save() {},
    };
    const service = loadSource('services/auth.service.js', {
        crypto: require('node:crypto'),
        sequelize: { Op: {} },
        '../config/env': { env: {} },
        '../models': { User: {
            async findOne(options) { queries.push(options); return user; },
            async update() { return [1]; },
        }, College: {}, EmailVerification: {}, PasswordReset: {} },
        '../utils/password.utils': { hashPassword() {}, async comparePassword(...args) { comparisons.push(args); return true; } },
        '../utils/jwt.util': {
            generateAccessToken: () => 'TEST_ACCESS_TOKEN',
            generateRefreshToken: () => 'TEST_ROTATED_REFRESH_TOKEN',
            verifyRefreshToken: () => ({ id: 'viewer' }),
        },
        '../utils/email.util': { sendEmail() {} },
        '../utils/emailTemplates': { verificationEmailTemplate() {}, resetPasswordEmailTemplate() {} },
    });
    await service.loginService({ email: 'owner@example.invalid', password: 'TEST_PLAINTEXT' });
    await service.refreshService(REFRESH_TOKEN);
    assert.ok(queries[0].attributes.includes('password'));
    assert.deepEqual(comparisons[0], ['TEST_PLAINTEXT', PASSWORD_HASH]);
    assert.equal(queries[1].where.refresh_token, REFRESH_TOKEN);
});

test('SEC-TEST-07 corrected backend paths do not log synthetic credentials', async () => {
    const logs = [];
    const controller = loadSource('controllers/auth.controller.js', {
        '../models': { User: {} },
        '../services/auth.service': {
            async loginService() {
                return { user: { id: 'viewer', email: 'owner@example.invalid', role: 'USER' }, accessToken: 'TEST_ACCESS_TOKEN', refreshToken: REFRESH_TOKEN };
            },
        },
        '../utils/response.utils.js': require('../utils/response.utils'),
        '../utils/authCookies': require('../utils/authCookies'),
    }, logs);
    const res = response();
    res.cookie = () => res;
    await controller.login({ body: { email: 'owner@example.invalid', password: 'TEST_PLAINTEXT' } }, res, (error) => { throw error; });
    assert.equal(res.code, 200);

    const loggerCalls = [];
    const { errorHandler } = loadSource('middlewares/error.middleware.js', {
        '../config/logger.js': { logger: { error: (...args) => loggerCalls.push(args) } },
    });
    const error = new Error('TEST_PLAINTEXT');
    error.stack = `TEST_PLAINTEXT ${REFRESH_TOKEN}`;
    const errorRes = response();
    errorHandler(error, {}, errorRes, () => {});
    assert.equal(errorRes.body.message, 'Internal Server Error');
    const output = JSON.stringify({ logs, loggerCalls });
    assert.ok(!output.includes('TEST_PLAINTEXT'));
    assert.ok(!output.includes(REFRESH_TOKEN));
});

test('SQL logging is disabled so query parameters cannot enter the log', () => {
    let options;
    class Sequelize {
        constructor(_name, _user, _pass, config) { options = config; }
    }
    loadSource('config/db.js', {
        sequelize: { Sequelize },
        './env.js': { env: { DB_NAME: 'test', DB_USER: 'test', DB_PASS: 'test', DB_HOST: 'localhost', DB_PORT: 5432 } },
        './logger.js': { logger: { info() {}, error() {}, debug() {} } },
    });
    assert.equal(options.logging, false);
});

test('SMTP diagnostics do not log recipients or raw authentication errors', async () => {
    const logs = [];
    const logger = { info: (...args) => logs.push(args), error: (...args) => logs.push(args) };
    const email = loadSource('utils/email.util.js', {
        nodemailer: {
            createTransport() {
                return {
                    verify(callback) { callback(new Error(REFRESH_TOKEN)); },
                    async sendMail() { throw new Error(REFRESH_TOKEN); },
                };
            },
        },
        '../config/env': { env: { SMTP_HOST: 'localhost', SMTP_PORT: 25, SMTP_SECURE: 'false', SMTP_USER: 'test', SMTP_PASS: 'test', SMTP_FROM: 'test@example.invalid' } },
        '../config/logger': { logger },
    });
    email.verifyEmailTransport();
    await assert.rejects(email.sendEmail({ to: 'recipient@example.invalid', subject: 'Test', html: 'Test' }), /Email delivery failed/);
    const successfulEmail = loadSource('utils/email.util.js', {
        nodemailer: {
            createTransport() {
                return { verify(callback) { callback(null, true); }, async sendMail() { return { messageId: REFRESH_TOKEN }; } };
            },
        },
        '../config/env': { env: { SMTP_HOST: 'localhost', SMTP_PORT: 25, SMTP_SECURE: 'false', SMTP_USER: 'test', SMTP_PASS: 'test', SMTP_FROM: 'test@example.invalid' } },
        '../config/logger': { logger },
    });
    successfulEmail.verifyEmailTransport();
    await successfulEmail.sendEmail({ to: 'recipient@example.invalid', subject: 'Test', html: 'Test' });
    const output = JSON.stringify(logs);
    assert.ok(!output.includes(REFRESH_TOKEN));
    assert.ok(!output.includes('recipient@example.invalid'));
});

test('explicit isolated runtime never creates or uses an SMTP transport', async () => {
    let created = 0;
    const logs = [];
    const email = loadSource('utils/email.util.js', {
        nodemailer: { createTransport() { created++; throw new Error('SMTP must remain isolated'); } },
        '../config/env': { env: {
            ISOLATED_RUNTIME_CONFIRM: 'I_AUTHORIZE_ISOLATED_RUNTIME',
            ISOLATED_RUNTIME_DB_NAME: 'isolated_test',
            DB_NAME: 'isolated_test', DB_HOST: '127.0.0.1',
        } },
        '../config/logger': { logger: { info: (...args) => logs.push(args), error: (...args) => logs.push(args) } },
    });
    email.verifyEmailTransport();
    const result = await email.sendEmail({ to: 'nobody@example.invalid', subject: 'Test', html: 'Test' });
    assert.equal(created, 0);
    assert.equal(result.messageId, 'isolated-no-delivery');
    assert.ok(logs.flat().includes('Isolated runtime mail delivery disabled'));
});
