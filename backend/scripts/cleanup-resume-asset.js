// Operator-only retry for an exact resume asset recorded in logs/error.log.
const cloudinary = require('cloudinary').v2;
const { env } = require('../config/env');

async function main() {
    if (process.env.RESUME_CLEANUP_CONFIRM !== 'I_AUTHORIZE_EXACT_ASSET_CLEANUP') {
        throw new Error('Exact asset cleanup confirmation is required');
    }
    const publicId = process.env.RESUME_CLEANUP_PUBLIC_ID;
    if (!/^interviewlog\/resumes\/[0-9a-f-]{36}\.pdf$/.test(publicId || '')) {
        throw new Error('A valid exact InterviewLog resume asset identifier is required');
    }
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
        throw new Error('Resume storage is not configured');
    }
    if (process.env.RESUME_CLEANUP_EXPECTED_DB_NAME !== env.DB_NAME) {
        throw new Error('Explicit database identity confirmation is required');
    }
    const { Interview, sequelize } = require('../models');
    try {
        const [identity] = await sequelize.query('SELECT current_database() AS database_name, current_user AS role_name');
        if (identity[0]?.database_name !== env.DB_NAME || identity[0]?.role_name !== env.DB_USER) {
            throw new Error('Connected database identity did not match the confirmed target');
        }
        if (await Interview.count({ where: { resume_public_id: publicId } }) !== 0) {
            throw new Error('Resume asset remains referenced by an interview');
        }
    cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY,
        api_secret: env.CLOUDINARY_API_SECRET, secure: true });
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
    if (!['ok', 'not found'].includes(result?.result)) throw new Error('Asset cleanup was not confirmed');
    console.log(`Exact resume asset cleanup: ${result.result}`);
    } finally {
        await sequelize.close();
    }
}

main().catch((error) => {
    console.error(`Resume asset cleanup failed: ${error.name}`);
    process.exitCode = 1;
});
