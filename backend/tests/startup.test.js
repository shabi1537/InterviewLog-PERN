const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const tick = () => new Promise((resolve) => setImmediate(resolve));

function runIsolatedServer({ connectDB, mode = 'development' }) {
    const events = [];
    const required = [];
    const exitCodes = [];
    const app = {
        use() {},
        listen(port, callback) {
            events.push(`listen:${port}`);
            callback();
        },
    };
    const express = () => app;
    express.json = () => () => {};
    express.urlencoded = () => () => {};

    const dependencies = {
        express,
        'cookie-parser': () => () => {},
        cors: () => () => {},
        './config/db.js': {
            connectDB: async () => {
                events.push('connect');
                return connectDB();
            },
            sequelize: { sync: () => events.push('sequelize.sync') },
        },
        './config/env.js': { env: { NODE_ENV: mode, PORT: 5000 } },
        './config/sync.js': { syncDB: () => events.push('syncDB') },
        './config/logger.js': { logger: { info() {}, error() {} } },
        './middlewares/error.middleware.js': { errorHandler() {} },
    };

    for (const route of [
        'auth', 'interviewExperiences', 'admin', 'user',
        'passwordReset', 'collegeUsers', 'friendship',
    ]) {
        dependencies[`./routes/${route}.routes.js`] = () => {};
    }
    dependencies['./routes/passwordReset.routes'] = () => {};

    vm.runInNewContext(serverSource, {
        require(id) {
            required.push(id);
            assert.ok(Object.hasOwn(dependencies, id), `Unexpected import: ${id}`);
            return dependencies[id];
        },
        process: { exit(code) { exitCodes.push(code); } },
    }, { filename: 'server.js' });

    return { events, required, exitCodes };
}

test('database authentication finishes before listening', async () => {
    let finishConnection;
    const connection = new Promise((resolve) => { finishConnection = resolve; });
    const result = runIsolatedServer({ connectDB: () => connection });

    await tick();
    assert.deepEqual(result.events, ['connect']);
    finishConnection();
    await tick();
    assert.deepEqual(result.events, ['connect', 'listen:5000']);
    assert.deepEqual(result.exitCodes, []);
});

test('ordinary startup does not load or invoke schema synchronization', async () => {
    const result = runIsolatedServer({ connectDB: async () => {} });
    await tick();

    assert.ok(!result.required.includes('./config/sync.js'));
    assert.deepEqual(result.events, ['connect', 'listen:5000']);
});

test('failed authentication prevents listening and follows the failure contract', async () => {
    const result = runIsolatedServer({ connectDB: async () => { throw new Error('isolated failure'); } });
    await tick();

    assert.deepEqual(result.events, ['connect']);
    assert.deepEqual(result.exitCodes, [1]);
});

test('development, test, and production startup never synchronize', async () => {
    for (const mode of ['development', 'test', 'production']) {
        const result = runIsolatedServer({ connectDB: async () => {}, mode });
        await tick();
        assert.deepEqual(result.events, ['connect', 'listen:5000'], mode);
        assert.ok(!result.required.includes('./config/sync.js'), mode);
    }
});
