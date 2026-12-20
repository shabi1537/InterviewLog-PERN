const { env } = require('./env');

const configuredOrigin = new URL(env.FRONTEND_URL).origin;
exports.allowedOrigins = env.NODE_ENV === 'production'
    ? [configuredOrigin]
    : [...new Set([configuredOrigin, 'http://localhost:5173', 'http://localhost:5174'])];
