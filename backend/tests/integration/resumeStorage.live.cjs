// Opt-in, synthetic Cloudinary verification. Does not connect to PostgreSQL.
const assert = require('node:assert/strict');
const { uploadResume, authorizedResumeUrl } = require('../../utils/resumeStorage');
const cloudinary = require('cloudinary').v2;

function syntheticPdf() {
    const chunks = ['%PDF-1.4\n'];
    const offsets = [0];
    for (const body of [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>',
        '<< /Length 0 >>\nstream\n\nendstream',
    ]) {
        offsets.push(Buffer.byteLength(chunks.join('')));
        chunks.push(`${offsets.length - 1} 0 obj\n${body}\nendobj\n`);
    }
    const startXref = Buffer.byteLength(chunks.join(''));
    chunks.push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (const offset of offsets.slice(1)) chunks.push(`${String(offset).padStart(10, '0')} 00000 n \n`);
    chunks.push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);
    return Buffer.from(chunks.join(''));
}

async function main() {
    assert.equal(process.env.RESUME_CLOUDINARY_LIVE_CONFIRM, 'I_AUTHORIZE_SYNTHETIC_RESUME');
    let publicId;
    try {
        const buffer = syntheticPdf();
        const metadata = await uploadResume({ originalname: 'RES-01-synthetic.pdf', mimetype: 'application/pdf', buffer });
        publicId = metadata.resume_public_id;
        const unsigned = await fetch(cloudinary.url(publicId, { resource_type: 'raw', type: 'authenticated', secure: true }),
            { signal: AbortSignal.timeout(15000) });
        assert.notEqual(unsigned.status, 200, 'Unsigned Cloudinary PDF delivery must be denied');
        const response = await fetch(authorizedResumeUrl(publicId), { signal: AbortSignal.timeout(15000) });
        assert.equal(response.status, 200, `Protected PDF delivery returned HTTP ${response.status}`);
        const delivered = Buffer.from(await response.arrayBuffer());
        assert.ok(delivered.subarray(0, 8).toString().startsWith('%PDF-'));
        console.log('Synthetic authenticated raw PDF upload, unsigned denial and short-lived delivery passed');
    } finally {
        if (publicId) {
            const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
            assert.equal(result.result, 'ok');
            console.log('Exact synthetic Cloudinary asset cleanup passed');
        }
    }
}

main().catch(error => {
    console.error(`Synthetic resume storage check failed: ${error.name}: ${error.message}`);
    process.exitCode = 1;
});
