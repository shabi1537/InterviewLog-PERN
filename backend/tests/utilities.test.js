const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeUserPair } = require('../utils/friendship.util');
const { encodeCursor, decodeCursor } = require('../utils/cursor.util');
const { successResponse, errorResponse } = require('../utils/response.utils');
const { signupSchema, loginSchema } = require('../validations/auth.validation');

test('normalizes a friendship pair regardless of input order', () => {
    const first = normalizeUserPair('user-a', 'user-b');
    const reversed = normalizeUserPair('user-b', 'user-a');
    assert.deepEqual(first, { user_one: 'user-a', user_two: 'user-b' });
    assert.deepEqual(reversed, first);
});

test('rejects a friendship with oneself', () => {
    assert.throws(() => normalizeUserPair('same', 'same'), /self/);
});

test('encodes and decodes a cursor payload', () => {
    const payload = { createdAt: '2026-02-03T10:22:11.123Z' };
    assert.deepEqual(decodeCursor(encodeCursor(payload)), payload);
    assert.equal(decodeCursor(null), null);
});

test('rejects malformed cursor input with a client error', () => {
    assert.throws(() => decodeCursor('not-json'), (error) => error.statusCode === 400);
    assert.throws(() => decodeCursor(42), (error) => error.statusCode === 400);
});

test('response helpers preserve status and envelope', () => {
    const response = () => ({
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; return this; },
    });
    const success = response();
    successResponse(success, 200, 'Done', { id: 'synthetic' });
    assert.equal(success.code, 200);
    assert.deepEqual(success.body, { success: true, message: 'Done', data: { id: 'synthetic' } });
    const failure = response();
    errorResponse(failure, 403, 'Denied');
    assert.equal(failure.code, 403);
    assert.deepEqual(failure.body, { success: false, message: 'Denied' });
});

test('login validation rejects missing credentials', () => {
    const result = loginSchema.validate({}, { abortEarly: false });
    assert.ok(result.error);
    assert.equal(result.error.details.length, 2);
});

test('signup validation rejects mismatched synthetic passwords', () => {
    const result = signupSchema.validate({
        full_name: 'Synthetic Student', email: 'student@example.invalid',
        password: 'TEST_ONLY_PASSWORD', confirm_password: 'DIFFERENT_TEST_PASSWORD',
        start_date: 2022, end_date: 2026, branch: 'CSE', stream: 'Engineering',
        college_name: 'Example College',
    });
    assert.ok(result.error);
    assert.ok(result.error.details.some((detail) => detail.path[0] === 'confirm_password'));
});
