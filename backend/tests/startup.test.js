const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const tick = () => new Promise((resolve) => setImmediate(resolve));

function runIsolatedServer({ connectDB, mode = 'development', runtime = false, databaseName = 'isolated_test' }) {
    const events = [];
    const required = [];
    const exitCodes = [];
    const app = { use() {} };
    const httpServer = {
        listen(port, hostOrCallback, callback) {
            events.push(`listen:${port}${callback ? `:${hostOrCallback}` : ''}`);
            (callback || hostOrCallback)();
        },
    };
    const dependencies = {
        './app.js': app,
        'node:http': { createServer(receivedApp) { assert.equal(receivedApp, app); events.push('http.create'); return httpServer; } },
        './socket/chat.socket.js': { attachChatSocket(receivedServer, origins) {
            assert.equal(receivedServer, httpServer);
            assert.ok(origins.includes('http://localhost:5173'));
            events.push('socket.attach');
        } },
        './config/origins.js': { allowedOrigins: ['http://localhost:5173'] },
        './config/db.js': {
            connectDB: async () => {
                events.push('connect');
                return connectDB();
            },
            sequelize: { sync: () => events.push('sequelize.sync') },
        },
        './config/env.js': { env: {
            NODE_ENV: mode, PORT: 5000, FRONTEND_URL: 'http://localhost:5173',
            ...(runtime && {
                ISOLATED_RUNTIME_CONFIRM: 'I_AUTHORIZE_ISOLATED_RUNTIME',
                ISOLATED_RUNTIME_DB_NAME: 'isolated_test',
                DB_NAME: databaseName, DB_USER: 'test_user', DB_HOST: '127.0.0.1', DB_PORT: 55432,
            }),
        } },
        './migrations/runner.js': {
            async verifyConnectedTarget(_sequelize, target) {
                events.push(`verify:${target.name}:${target.port}`);
            },
        },
        './config/sync.js': { syncDB: () => events.push('syncDB') },
        './config/logger.js': { logger: { info() {}, error() {} } },
        './utils/email.util.js': { verifyEmailTransport() { events.push('smtp.verify'); } },
    };

    vm.runInNewContext(serverSource, {
        require(id) {
            required.push(id);
            assert.ok(Object.hasOwn(dependencies, id), `Unexpected import: ${id}`);
            return dependencies[id];
        },
        process: { exit(code) { exitCodes.push(code); } },
        URL,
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
    assert.deepEqual(result.events, ['connect', 'smtp.verify', 'http.create', 'socket.attach', 'listen:5000']);
    assert.deepEqual(result.exitCodes, []);
});

test('ordinary startup does not load or invoke schema synchronization', async () => {
    const result = runIsolatedServer({ connectDB: async () => {} });
    await tick();

    assert.ok(!result.required.includes('./config/sync.js'));
    assert.deepEqual(result.events, ['connect', 'smtp.verify', 'http.create', 'socket.attach', 'listen:5000']);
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
        assert.deepEqual(result.events, ['connect', 'smtp.verify', 'http.create', 'socket.attach', 'listen:5000'], mode);
        assert.ok(!result.required.includes('./config/sync.js'), mode);
    }
});

test('isolated runtime verifies the connected target before listening', async () => {
    const result = runIsolatedServer({ connectDB: async () => {}, runtime: true });
    await tick();
    assert.deepEqual(result.events, ['connect', 'verify:isolated_test:55432', 'smtp.verify', 'http.create', 'socket.attach', 'listen:5000:127.0.0.1']);
    assert.ok(result.required.includes('./migrations/runner.js'));
});

test('isolated runtime refuses a target-name mismatch before listening', async () => {
    const result = runIsolatedServer({ connectDB: async () => {}, runtime: true, databaseName: 'wrong' });
    await tick();
    assert.deepEqual(result.events, ['connect']);
    assert.deepEqual(result.exitCodes, [1]);
});
