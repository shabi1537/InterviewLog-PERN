const { logger } = require("../config/logger.js");

exports.errorHandler = (err, req, res, next) => {
    // Log error (for debugging)
    logger.error(err.stack || err.message);

    // Check if status code already set, else default to 500
    const statusCode = err.statusCode || 500;
    const errorCode = err.errorCode || 'INTERNAL_ERROR'

    return res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        errorCode,
    });
};
