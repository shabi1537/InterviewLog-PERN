// Compatibility adapter for the existing /api/password-reset routes.
// The /api/auth recovery routes and these routes share one implementation.
const {
    forgotPasswordService,
    verifyPasswordResetTokenService,
    resetPasswordService,
} = require('./auth.service');

module.exports = {
    requestPasswordResetService: forgotPasswordService,
    verifyPasswordResetTokenService,
    resetPasswordService,
};
