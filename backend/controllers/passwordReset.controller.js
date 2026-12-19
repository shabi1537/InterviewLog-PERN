const {
  requestPasswordResetService,
  verifyPasswordResetTokenService,
  resetPasswordService
} = require("../services/passwordReset.service");

const { successResponse } = require("../utils/response.utils");

exports.requestPasswordReset = async (req, res, next) => {
  try {
    const { email } = req.body;

    await requestPasswordResetService(email);

    return successResponse(res, 200, "If an account exists, a reset link has been sent.");
  } catch (error) {
    next(error);
  }
};

exports.verifyPasswordResetToken = async (req, res, next) => {
  try {
    const { token } = req.params;

    await verifyPasswordResetTokenService(token);

    return successResponse(res, 200, "Token is valid");
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    await resetPasswordService(token, newPassword);

    return successResponse(res, 200, "Password reset successfully");
  } catch (error) {
    next(error);
  }
};
