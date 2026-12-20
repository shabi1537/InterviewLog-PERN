const path = require('path');

// Load .env file
require('dotenv').config({
    path: path.resolve(process.cwd(), '.env')
});

// Helper function: ensures required env variables exist
const requireEnv = (key) => {
    if (!process.env[key]) {
        throw new Error(`Environment variable is missing: ${key}`);
    }
    return process.env[key];
}

// Exported environment configuration
exports.env = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT || 5000,

    DB_NAME: requireEnv('DB_NAME'),
    DB_USER: requireEnv('DB_USER'),
    DB_PASS: requireEnv('DB_PASS'),
    DB_HOST: requireEnv('DB_HOST'),
    DB_PORT: process.env.DB_PORT || 5432,

    JWT_SECRET: requireEnv('JWT_SECRET'),
    REFRESH_SECRET: requireEnv('REFRESH_SECRET'),

    // SMTP / Email configuration
    SMTP_HOST: requireEnv('SMTP_HOST'),
    SMTP_PORT: process.env.SMTP_PORT || 587,
    SMTP_SECURE: process.env.SMTP_SECURE || 'false', // string, will convert later
    SMTP_USER: requireEnv('SMTP_USER'),
    SMTP_PASS: requireEnv('SMTP_PASS'),
    SMTP_FROM: requireEnv('SMTP_FROM'),
    FRONTEND_URL: requireEnv('FRONTEND_URL'), // For reset password link

    // Optional until a resume is uploaded or viewed.
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,

    // Explicitly opt-in local runtime verification. Normal application behavior is unchanged.
    ISOLATED_RUNTIME_CONFIRM: process.env.ISOLATED_RUNTIME_CONFIRM,
    ISOLATED_RUNTIME_DB_NAME: process.env.ISOLATED_RUNTIME_DB_NAME,
};
