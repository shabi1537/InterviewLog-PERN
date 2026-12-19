const crypto = require("crypto");
const db = require('../models')

const { User, PasswordReset } = db
const { hashPassword } = require("../utils/password.utils");
const { sendEmail } = require("../utils/email.util"); // assume you have email util


// 1. Request password reset
exports.requestPasswordResetService = async (email) => {
    // 1. Find user
    const user = await User.findOne({ where: { email: email } });
    if (!user) {
        const err = new Error("User not found");
        err.statusCode = 404;
        err.errorCode = 'USER_NOTFOUND'
        throw err;
    }

    // 2. Generate unique token
    const token = crypto.randomBytes(32).toString("hex");

    // 3. Set expiry (1 hour)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // 4. Save token in PasswordReset table
    await PasswordReset.create({
        user_id: user.id,
        token,
        expires_at: expiresAt,
    });

    // 5. Send email (link contains token)
    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${token}`;
    await sendEmail(user.email, "Password Reset Request", `Click here to reset your password: ${resetLink}`);

    return true;
};

// 2. Verify token
exports.verifyPasswordResetTokenService = async (token) => {
    const resetRecord = await PasswordReset.findOne({ where: { token } });

    if (!resetRecord) {
        const err = new Error("Invalid token");
        err.statusCode = 400;
        err.errorCode = 'INVALID_TOKEN'
        throw err;
    }

    if (resetRecord.used) {
        const err = new Error("Token already used");
        err.errorCode = 'TOKEN_USED'
        err.statusCode = 400;
        throw err;
    }

    if (new Date(resetRecord.expires_at) < new Date()) {
        const err = new Error("Token expired");
        err.statusCode = 400;
        err.errorCode = 'TOKEN_USED'
        throw err;
    }

    return resetRecord;
};

// 3. Reset password
exports.resetPasswordService = async (token, newPassword) => {
    // 1. Verify token
    const resetRecord = await this.verifyPasswordResetTokenService(token);

    // 2. Find user
    const user = await User.findByPk(resetRecord.user_id);

    // 3. Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // 4. Update user password
    user.password = hashedPassword;
    await user.save();

    // 5. Mark token as used
    resetRecord.used = true;
    await resetRecord.save();

    return { message: "Password successfully reset" };
};
