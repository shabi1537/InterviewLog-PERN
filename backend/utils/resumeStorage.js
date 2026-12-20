const crypto = require('node:crypto');
const path = require('node:path');
const cloudinary = require('cloudinary').v2;
const { env } = require('../config/env');
const { logger } = require('../config/logger');

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const RESOURCE_TYPE = 'raw';
const DELIVERY_TYPE = 'authenticated';
const PREFIX = 'interviewlog/resumes/';

function clientError(message) {
    const error = new Error(message);
    error.statusCode = 400;
    error.errorCode = 'INVALID_RESUME';
    return error;
}

function validateResume(file) {
    if (!file) return null;
    const name = path.win32.basename(path.posix.basename(file.originalname || ''))
        .replace(/[\x00-\x1f\x7f]/g, '').trim();
    if (!name || name.length > 255 || !/\.pdf$/i.test(name) || file.mimetype !== 'application/pdf') {
        throw clientError('Resume must be a PDF file');
    }
    if (!Buffer.isBuffer(file.buffer) || file.buffer.length === 0 || file.buffer.length > MAX_RESUME_BYTES ||
        !/^%PDF-(?:1\.[0-7]|2\.0)\b/.test(file.buffer.subarray(0, 16).toString('latin1')) ||
        !file.buffer.subarray(-1024).toString('latin1').includes('%%EOF')) {
        throw clientError('Resume PDF content is invalid or exceeds 5 MB');
    }
    return { filename: name, size: file.buffer.length };
}

function configuredClient() {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
        const error = new Error('Resume storage is not configured');
        error.statusCode = 503;
        throw error;
    }
    cloudinary.config({
        cloud_name: env.CLOUDINARY_CLOUD_NAME,
        api_key: env.CLOUDINARY_API_KEY,
        api_secret: env.CLOUDINARY_API_SECRET,
        secure: true,
    });
    return cloudinary;
}

async function uploadResume(file) {
    const { filename, size } = validateResume(file);
    const client = configuredClient();
    const publicId = `${PREFIX}${crypto.randomUUID()}.pdf`;
    let result;
    try {
        result = await new Promise((resolve, reject) => {
            const stream = client.uploader.upload_stream({
                resource_type: RESOURCE_TYPE,
                type: DELIVERY_TYPE,
                public_id: publicId,
                overwrite: false,
            }, (error, uploaded) => error ? reject(error) : resolve(uploaded));
            stream.end(file.buffer);
        });
    } catch (error) {
        logger.error('Resume upload outcome requires inspection', { publicId, reason: 'upload-result-uncertain' });
        throw error;
    }
    if (result?.public_id !== publicId || result?.resource_type !== RESOURCE_TYPE || result?.type !== DELIVERY_TYPE) {
        const error = new Error('Resume storage returned unexpected asset metadata');
        logger.error('Resume upload outcome requires inspection', { publicId, reason: 'unexpected-upload-metadata' });
        throw error;
    }
    return { resume_public_id: publicId, resume_filename: filename, resume_size_bytes: size };
}

async function cleanupResume(publicId, reason) {
    if (!publicId) return;
    try {
        // A database failure can be ambiguous. Never remove an asset still referenced by any interview.
        const { Interview } = require('../models');
        if (await Interview.count({ where: { resume_public_id: publicId } }) !== 0) {
            throw new Error('Resume asset remains referenced');
        }
        const result = await configuredClient().uploader.destroy(publicId, {
            resource_type: RESOURCE_TYPE, type: DELIVERY_TYPE, invalidate: true,
        });
        if (!['ok', 'not found'].includes(result?.result)) throw new Error('Asset deletion was not confirmed');
    } catch {
        // Public IDs are retryable references, not credentials or unrestricted URLs.
        logger.error('Resume asset cleanup required', { publicId, reason });
    }
}

function authorizedResumeUrl(publicId, attachment = false) {
    if (!publicId?.startsWith(PREFIX) || !publicId.endsWith('.pdf')) {
        throw new Error('Stored resume asset identifier is invalid');
    }
    return configuredClient().utils.private_download_url(publicId, 'pdf', {
        resource_type: RESOURCE_TYPE,
        type: DELIVERY_TYPE,
        expires_at: Math.floor(Date.now() / 1000) + 60,
        attachment,
    });
}

module.exports = { MAX_RESUME_BYTES, validateResume, uploadResume, cleanupResume, authorizedResumeUrl };
