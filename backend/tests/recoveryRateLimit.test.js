const { test } = require('node:test');
const assert = require('node:assert/strict');
const { recoveryRateLimit } = require('../middlewares/recoveryRateLimit.middleware');

test('recovery requests are limited to five attempts per address', () => {
    const request = { ip: 'synthetic-recovery-test-address' };
    let continued = 0;
    let status;
    const response = {
        set() { return this; },
        status(value) { status = value; return this; },
        json(body) { return body; },
    };
    for (let attempt = 0; attempt < 5; attempt++) {
        recoveryRateLimit(request, response, () => { continued++; });
    }
    const blocked = recoveryRateLimit(request, response, () => { continued++; });
    assert.equal(continued, 5);
    assert.equal(status, 429);
    assert.equal(blocked.errorCode, 'RATE_LIMITED');
});
