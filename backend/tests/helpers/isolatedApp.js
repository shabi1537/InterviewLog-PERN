const Module = require('node:module');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Sequelize } = require('sequelize');

const backendRoot = path.resolve(__dirname, '..', '..');

function loadIsolatedApp() {
    const calls = { authenticate: 0, query: 0, sync: 0, smtpVerify: 0, smtpSend: 0 };
    const original = {
        load: Module._load,
        authenticate: Sequelize.prototype.authenticate,
        query: Sequelize.prototype.query,
        sync: Sequelize.prototype.sync,
    };
    const blocked = (name) => async () => {
        calls[name]++;
        throw new Error(`${name} is blocked in isolated tests`);
    };
    Sequelize.prototype.authenticate = blocked('authenticate');
    Sequelize.prototype.query = blocked('query');
    Sequelize.prototype.sync = blocked('sync');

    const env = {
        NODE_ENV: 'test', PORT: 0,
        DB_NAME: 'synthetic', DB_USER: 'synthetic', DB_PASS: 'synthetic',
        DB_HOST: '127.0.0.1', DB_PORT: 1,
        JWT_SECRET: 'TEST_ONLY_ACCESS_SECRET', REFRESH_SECRET: 'TEST_ONLY_REFRESH_SECRET',
        SMTP_HOST: '127.0.0.1', SMTP_PORT: 1, SMTP_SECURE: 'false',
        SMTP_USER: 'synthetic', SMTP_PASS: 'synthetic', SMTP_FROM: 'test@example.invalid',
        FRONTEND_URL: 'http://127.0.0.1',
    };
    const logger = { info() {}, error() {}, debug() {} };
    Module._load = function isolatedLoad(request, parent, isMain) {
        const localParent = parent?.filename?.startsWith(backendRoot);
        if (localParent && request.startsWith('.')) {
            const resolved = Module._resolveFilename(request, parent);
            if (resolved === path.join(backendRoot, 'config', 'env.js')) return { env };
            if (resolved === path.join(backendRoot, 'config', 'logger.js')) return { logger };
        }
        if (localParent && request === 'nodemailer') {
            return {
                createTransport() {
                    return {
                        verify() { calls.smtpVerify++; throw new Error('SMTP blocked in isolated tests'); },
                        sendMail() { calls.smtpSend++; throw new Error('SMTP blocked in isolated tests'); },
                    };
                },
            };
        }
        return original.load.call(this, request, parent, isMain);
    };

    const previousDirectory = process.cwd();
    const isolatedDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'interviewlog-test-'));
    try {
        process.chdir(isolatedDirectory);
        const app = require('../../app');
        const models = require('../../models');
        if (require.cache[require.resolve('../../config/env.js')]) {
            throw new Error('Real environment configuration loaded during isolated app import');
        }
        return {
            app,
            models,
            env,
            calls,
            cleanup() {
                Module._load = original.load;
                Sequelize.prototype.authenticate = original.authenticate;
                Sequelize.prototype.query = original.query;
                Sequelize.prototype.sync = original.sync;
            },
        };
    } catch (error) {
        Module._load = original.load;
        Sequelize.prototype.authenticate = original.authenticate;
        Sequelize.prototype.query = original.query;
        Sequelize.prototype.sync = original.sync;
        throw error;
    } finally {
        process.chdir(previousDirectory);
        fs.rmdirSync(isolatedDirectory);
    }
}

module.exports = { loadIsolatedApp };
