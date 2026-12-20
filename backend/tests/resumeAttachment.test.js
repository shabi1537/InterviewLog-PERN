const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const jwt = require('jsonwebtoken');
const { loadIsolatedApp } = require('./helpers/isolatedApp');

function load(relativePath, dependencies) {
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8'), {
        module, exports: module.exports, Buffer,
        require(id) {
            assert.ok(Object.hasOwn(dependencies, id), `Unexpected import: ${id}`);
            return dependencies[id];
        },
    }, { filename: relativePath });
    return module.exports;
}

const pdf = (content = '%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF') => ({
    originalname: 'synthetic.pdf', mimetype: 'application/pdf', buffer: Buffer.from(content),
});

function storageHarness() {
    const uploads = [];
    const deletions = [];
    const links = [];
    const logs = [];
    let referenceCount = 0;
    const client = {
        config() {},
        uploader: {
            upload_stream(options, callback) {
                uploads.push(options);
                return { end() { callback(null, { public_id: options.public_id, resource_type: options.resource_type, type: options.type }); } };
            },
            async destroy(id, options) { deletions.push({ id, options }); return { result: 'ok' }; },
        },
        utils: {
            private_download_url(id, format, options) { links.push({ id, format, options }); return 'https://synthetic.invalid/short-lived'; },
        },
    };
    const storage = load('utils/resumeStorage.js', {
        'node:crypto': require('node:crypto'), 'node:path': path,
        cloudinary: { v2: client },
        '../config/env': { env: {
            CLOUDINARY_CLOUD_NAME: 'synthetic', CLOUDINARY_API_KEY: 'synthetic', CLOUDINARY_API_SECRET: 'synthetic',
        } },
        '../config/logger': { logger: { error: (...args) => logs.push(args) } },
        '../models': { Interview: { async count() { return referenceCount; } } },
    });
    return { storage, uploads, deletions, links, logs, client, setReferenceCount: (count) => { referenceCount = count; } };
}

function serviceHarness(storage, interviewOverrides = {}) {
    const writes = [];
    const model = {
        async findOne() { return { resume_public_id: 'interviewlog/resumes/old.pdf' }; },
        async update(values, options) { writes.push({ values, options }); return [1, [values]]; },
        async create(values) { writes.push({ values }); return values; },
        ...interviewOverrides,
    };
    const service = load('services/interviewExperiences.service.js', {
        sequelize: { Op: { is: Symbol('is') } },
        '../models': { User: { async findByPk() { return { id: 'owner', college_id: 'college' }; } }, Interview: model, College: {} },
        '../utils/cursor.util': { encodeCursor() {}, decodeCursor() {} },
        '../utils/resumeStorage': storage,
    });
    return { service, writes, model };
}

test('JSON submission remains valid without storage configuration or upload', async () => {
    const { service, writes } = serviceHarness({ uploadResume() { throw new Error('should not upload'); } });
    const created = await service.createInterviewExperienceService('owner', { title: 'Synthetic' });
    assert.equal(created.title, 'Synthetic');
    assert.equal(writes[0].values.user_id, 'owner');
    assert.equal(writes[0].values.resume_public_id, undefined);
});

test('valid PDF is bounded, uploaded as authenticated raw, and failures reject invalid bytes', async () => {
    const { storage, uploads, deletions, links, logs, client, setReferenceCount } = storageHarness();
    const metadata = await storage.uploadResume(pdf());
    assert.ok(metadata.resume_public_id.startsWith('interviewlog/resumes/'));
    assert.equal(metadata.resume_filename, 'synthetic.pdf');
    assert.equal(metadata.resume_size_bytes, pdf().buffer.length);
    assert.equal(uploads[0].resource_type, 'raw');
    assert.equal(uploads[0].type, 'authenticated');
    assert.equal(uploads[0].overwrite, false);
    assert.throws(() => storage.validateResume(pdf('not a pdf %%EOF')), /invalid/);
    assert.throws(() => storage.validateResume({ ...pdf(), originalname: 'payload.exe' }), /PDF/);
    assert.throws(() => storage.validateResume({ ...pdf(), buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }), /5 MB/);
    storage.authorizedResumeUrl(metadata.resume_public_id, true);
    assert.equal(links[0].options.type, 'authenticated');
    assert.equal(links[0].options.resource_type, 'raw');
    assert.ok(links[0].options.expires_at <= Math.floor(Date.now() / 1000) + 60);
    await storage.cleanupResume(metadata.resume_public_id, 'test');
    assert.equal(deletions[0].id, metadata.resume_public_id);
    setReferenceCount(1);
    await storage.cleanupResume(metadata.resume_public_id, 'still-referenced');
    assert.equal(deletions.length, 1);
    assert.equal(logs[0][1].reason, 'still-referenced');
    setReferenceCount(0);
    client.uploader.destroy = async () => { throw new Error('synthetic storage outage'); };
    await storage.cleanupResume(metadata.resume_public_id, 'retry-test');
    assert.equal(logs[1][1].publicId, metadata.resume_public_id);
    assert.equal(logs[1][1].reason, 'retry-test');
});

test('an uncertain upload result cannot delete an existing asset with the requested ID', async () => {
    const { storage, client, deletions, logs } = storageHarness();
    client.uploader.upload_stream = (_options, callback) => ({ end() { callback(new Error('synthetic ID collision')); } });
    await assert.rejects(storage.uploadResume(pdf()), /synthetic ID collision/);
    assert.equal(deletions.length, 0);
    assert.equal(logs[0][0], 'Resume upload outcome requires inspection');
});

test('new asset is cleaned when the interview insert fails', async () => {
    const cleaned = [];
    const storage = {
        async uploadResume() { return { resume_public_id: 'interviewlog/resumes/new.pdf' }; },
        async cleanupResume(id) { cleaned.push(id); },
    };
    const { service } = serviceHarness(storage, { async create() { throw new Error('database failed'); } });
    await assert.rejects(service.createInterviewExperienceService('owner', {}, pdf()), /database failed/);
    assert.deepEqual(cleaned, ['interviewlog/resumes/new.pdf']);
});

test('replacement and removal reset moderation; old asset is cleaned after successful write', async () => {
    const events = [];
    const storage = {
        async uploadResume() { events.push('upload'); return { resume_public_id: 'interviewlog/resumes/new.pdf', resume_filename: 'new.pdf', resume_size_bytes: 100 }; },
        async cleanupResume(id) { events.push(`cleanup:${id}`); },
    };
    const { service, writes } = serviceHarness(storage, {
        async update(values, options) { events.push('database'); writes.push({ values, options }); return [1, [values]]; },
    });
    await service.updateInterviewExperienceService('id', 'owner', {}, pdf());
    assert.deepEqual(events, ['upload', 'database', 'cleanup:interviewlog/resumes/old.pdf']);
    assert.equal(writes[0].values.status, 'PENDING');
    assert.equal(writes[0].values.rejection_reason, null);
    events.length = 0;
    await service.updateInterviewExperienceService('id', 'owner', { remove_resume: true });
    assert.equal(writes[1].values.resume_public_id, null);
    assert.deepEqual(events, ['database', 'cleanup:interviewlog/resumes/old.pdf']);
});

test('failed replacement cleans only the new asset and preserves the old reference', async () => {
    const cleaned = [];
    const storage = {
        async uploadResume() { return { resume_public_id: 'interviewlog/resumes/new.pdf' }; },
        async cleanupResume(id) { cleaned.push(id); },
    };
    const { service } = serviceHarness(storage, { async update() { throw new Error('database failed'); } });
    await assert.rejects(service.updateInterviewExperienceService('id', 'owner', {}, pdf()), /database failed/);
    assert.deepEqual(cleaned, ['interviewlog/resumes/new.pdf']);
});

test('resume access checks owner, approved same-college viewer, and pending admin scope', async () => {
    const queried = [];
    let authorized = true;
    const storage = { authorizedResumeUrl() { return 'https://synthetic.invalid/short-lived'; } };
    const { service } = serviceHarness(storage, {
        async findOne(options) {
            queried.push(options.where);
            return authorized ? { resume_public_id: 'interviewlog/resumes/file.pdf' } : null;
        },
    });
    const owner = { id: 'owner', college_id: 'college', role: 'USER' };
    assert.equal(await service.getResumeAccessService('id', owner, 'owner', false), 'https://synthetic.invalid/short-lived');
    assert.equal(queried[0].user_id, 'owner');
    assert.equal(await service.getResumeAccessService('id', owner, 'college', false), 'https://synthetic.invalid/short-lived');
    assert.equal(queried[1].college_id, 'college');
    assert.equal(queried[1].status, 'APPROVED');
    await assert.rejects(service.getResumeAccessService('id', owner, 'adminPending', false), { statusCode: 404 });
    assert.equal(await service.getResumeAccessService('id', { role: 'ADMIN' }, 'adminPending', false), 'https://synthetic.invalid/short-lived');
    assert.equal(queried[2].status, 'PENDING');
    authorized = false;
    await assert.rejects(service.getResumeAccessService('id', owner, 'owner', false), { statusCode: 404 });
});

test('resume HTTP routes deny anonymous, unauthorized college and non-admin requests', async () => {
    const isolated = loadIsolatedApp();
    const { User, Interview } = isolated.models;
    const previousUserLookup = User.findByPk;
    const previousInterviewLookup = Interview.findOne;
    User.findByPk = async () => ({ id: 'viewer', college_id: 'college', role: 'USER', is_active: true });
    Interview.findOne = async () => null;
    let server;
    try {
        server = await new Promise(resolve => {
            const listener = isolated.app.listen(0, '127.0.0.1', () => resolve(listener));
        });
        const base = `http://127.0.0.1:${server.address().port}/api`;
        const id = '00000000-0000-4000-8000-000000000001';
        const path = `/interview-experiences/college/${id}/resume`;
        assert.equal((await fetch(base + path)).status, 401);
        const cookie = `access_token=${jwt.sign({ id: 'viewer' }, isolated.env.JWT_SECRET)}`;
        assert.equal((await fetch(base + path, { headers: { Cookie: cookie } })).status, 404);
        assert.equal((await fetch(`${base}/admin/interviews/pending/${id}/resume`, { headers: { Cookie: cookie } })).status, 403);
    } finally {
        User.findByPk = previousUserLookup;
        Interview.findOne = previousInterviewLookup;
        if (server) {
            server.closeAllConnections();
            await new Promise(resolve => server.close(resolve));
        }
        isolated.cleanup();
    }
});
