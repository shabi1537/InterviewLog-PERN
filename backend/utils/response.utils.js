/**
 * Success Response Helper
 * -----------------------
 * @param {object} res  - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Success message
 * @param {object|null} data - Optional data object
 */
exports.successResponse = (res, statusCode, message, data = null) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};



/**
 * Error Response Helper
 * ---------------------
 * NOTE: This is hardly used because global error handler will handle errors.
 * But for some rare cases (manual error), this is useful.
 *
 * @param {object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 */
exports.errorResponse = (res, statusCode, message) => {
    return res.status(statusCode).json({
        success: false,
        message,
    });
};
