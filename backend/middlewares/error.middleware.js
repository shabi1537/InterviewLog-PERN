const { logger } = require("../config/logger.js");

exports.errorHandler = (err, req, res, next) => {
    // Check if status code already set, else default to 500
    const statusCode = err.statusCode || 500;
    const errorCode = statusCode >= 500 ? 'INTERNAL_ERROR' : err.errorCode || 'INTERNAL_ERROR'
    logger.error('Request failed', { statusCode });

    return res.status(statusCode).json({
        success: false,
        message: statusCode >= 500 ? "Internal Server Error" : err.message || "Internal Server Error",
        errorCode,
    });
};
