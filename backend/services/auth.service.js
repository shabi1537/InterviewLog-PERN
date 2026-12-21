const crypto = require('crypto')
const { Op } = require('sequelize')
const { env } = require('../config/env')

const db = require('../models');
const { User, College, EmailVerification, PasswordReset } = db;

const { hashPassword, comparePassword } = require('../utils/password.utils');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt.util');
const { sendEmail } = require("../utils/email.util");
const { verificationEmailTemplate, resetPasswordEmailTemplate } = require("../utils/emailTemplates");

const sendVerificationEmail = async (email, token) => {
    try {
        await sendEmail({
            to: email,
            subject: 'Verify your email address',
            html: verificationEmailTemplate(`${env.FRONTEND_URL.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`),
        });
    } catch {
        const err = new Error('Verification email could not be sent. Please request another link after one minute.');
        err.errorCode = 'EMAIL_DELIVERY_FAILED';
        err.statusCode = 503;
        throw err;
    }
};


//Services


exports.signupService = async (userData) => {
    const email = userData.email.trim().toLowerCase();
    const transaction = await db.sequelize.transaction();

    try {
        const selectedCollege = await College.findByPk(userData.college_id, { transaction });
        if (!selectedCollege?.aishe_code ||
            !['colleges', 'universities'].includes(selectedCollege.institution_category)) {
            const err = new Error('Select an available college from the directory.');
            err.statusCode = 400;
            err.errorCode = 'INVALID_COLLEGE';
            throw err;
        }
        const existingUser = await User.findOne({
            where: { email },
            transaction
        });

        if (existingUser) {
            const err = new Error("Account already exists. Please log in.");
            err.errorCode = 'USER_EXIST';
            err.statusCode = 400;
            throw err;
        }

        const pending = await EmailVerification.findOne({ where: { email }, transaction });
        if (pending) {
            const err = new Error('Verification is pending. Please request a new link.');
            err.errorCode = 'VERIFICATION_PENDING';
            err.statusCode = 409;
            throw err;
        }

        const hashedPassword = await hashPassword(userData.password);
        const token = crypto.randomBytes(32).toString('hex');
        const digest = crypto.createHash('sha256').update(token).digest('hex');
        await EmailVerification.create({
            full_name: userData.full_name,
            email,
            password: hashedPassword,
            branch: userData.branch,
            stream: userData.stream,
            start_date: userData.start_date,
            end_date: userData.end_date,
            college_name: selectedCollege.name,
            college_id: selectedCollege.id,
            avatar_key: userData.avatar_key,
            token: digest,
            expires_at: new Date(Date.now() + 15 * 60 * 1000),
        }, { transaction });

        await transaction.commit();
        await sendVerificationEmail(email, token);
        return true;

    } catch (error) {
        if (!transaction.finished) await transaction.rollback();
        throw error;
    }
};






exports.verifyEmailService = async (token) => {

    if (!token) {
        const err = new Error("Verification token is missing");
        err.errorCode = 'VERIFICATION_TOKEN_MISSING';
        err.statusCode = 400;
        throw err;
    }

    const digest = crypto.createHash('sha256').update(token).digest('hex');
    const transaction = await db.sequelize.transaction();

    try {
        // 1- Find verification record
        const verification = await EmailVerification.findOne({
            where: { token: digest },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        if (!verification) {
            const err = new Error("Invalid or already used verification link");
            err.errorCode = 'INVALID_VERIFICATION_TOKEN';
            err.statusCode = 400;
            throw err;
        }

        // 2- Check expiry
        if (verification.expires_at < new Date()) {
            const err = new Error("Verification link has expired");
            err.errorCode = 'VERIFICATION_LINK_EXPIRED';
            err.statusCode = 400;
            throw err;
        }

        // 3- Check if user already exists (edge case)
        const existingUser = await User.findOne({
            where: { email: verification.email },
            transaction
        });

        if (existingUser) {
            const err = new Error("Account already verified. Please login.");
            err.errorCode = 'USER_EXIST';
            err.statusCode = 400;
            throw err;
        }

        // Old pending rows have only a name. Resolve them only if that name is unambiguous.
        let college = verification.college_id
            ? await College.findByPk(verification.college_id, { transaction }) : null;
        if (!verification.college_id) {
            const matches = await College.findAll({
                where: { name: verification.college_name }, limit: 2, transaction,
            });
            if (matches.length === 1) college = matches[0];
        }
        if (!college) {
            const err = new Error('College selection is no longer available. Please contact support.');
            err.statusCode = 409;
            err.errorCode = 'COLLEGE_SELECTION_UNAVAILABLE';
            throw err;
        }

        // 5- Create user
        await User.create({
            full_name: verification.full_name,
            email: verification.email,
            password: verification.password,
            branch: verification.branch,
            stream: verification.stream,
            start_date: verification.start_date,
            end_date: verification.end_date,
            college_id: college.id,
            role: "USER",
            avatar_type: "PRESET",
            avatar_key: verification.avatar_key,
        }, { transaction });

        // 6- Delete verification record (single-use)
        await verification.destroy({ transaction });

        await transaction.commit();
        return true;

    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};




exports.resendEmailService = async (address) => {
    const email = address.trim().toLowerCase();
    const pending = await EmailVerification.findOne({ where: { email } });
    if (!pending || await User.findOne({ where: { email } })) return;

    const token = crypto.randomBytes(32).toString('hex');
    const digest = crypto.createHash('sha256').update(token).digest('hex');
    const [changed] = await EmailVerification.update(
        { token: digest, expires_at: new Date(Date.now() + 15 * 60 * 1000) },
        { where: { id: pending.id, updatedAt: { [Op.lt]: new Date(Date.now() - 60 * 1000) } } }
    );
    if (!changed) return;
    try {
        await sendVerificationEmail(email, token);
    } catch (error) {
        // Keep the public resend response identical for pending and unknown accounts.
        if (error.errorCode !== 'EMAIL_DELIVERY_FAILED') throw error;
    }
};


exports.loginService = async (credentials) => {

    let { email, password } = credentials;
    email = email.toLowerCase();

    const user = await User.findOne({
        where: { email },
        attributes: ['id', 'role', 'email', 'password', 'is_active']
    });

    if (!user) {
        const err = new Error("User does not exist");
        err.errorCode = 'USER_NOTFOUND'
        err.statusCode = 404;
        throw err;
    }

    const isPasswordCorrect = await comparePassword(password, user.password);

    if (!isPasswordCorrect) {
        const err = new Error("Invalid credentials");
        err.errorCode = 'INVALID_CREDENTIALS'
        err.statusCode = 401;
        throw err;
    }

    if (!user.is_active) {
        const err = new Error('Account is deactivated');
        err.errorCode = 'ACCOUNT_DEACTIVATED';
        err.statusCode = 403;
        throw err;
    }

    const accessToken = generateAccessToken({ id: user.id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user.id, email: user.email });

    // Save refresh token in DB
    user.refresh_token = refreshToken;
    await user.save();

    return { user, accessToken, refreshToken };
};




exports.refreshService = async (refreshToken) => {

    // 1. Check token existence
    if (!refreshToken) {
        const err = new Error("No refresh token provided");
        err.errorCode = 'REFRESH_TOKEN_MISSING'
        err.statusCode = 400;
        throw err;
    }

    // Verify signature and expiry before looking up a stored session.
    let decoded;
    try {
        decoded = verifyRefreshToken(refreshToken);
    } catch {
        const err = new Error('Invalid refresh token');
        err.errorCode = 'INVALID_REFRESH_TOKEN';
        err.statusCode = 401;
        throw err;
    }

    // 2. Find the active user with this refresh token
    const user = await User.findOne({
        where: { id: decoded.id, refresh_token: refreshToken, is_active: true }
    });

    if (!user) {
        const err = new Error("Invalid refresh token");
        err.errorCode = 'INVALID_REFRESH_TOKEN'
        err.statusCode = 401;
        throw err;
    }

    // 4. Generate new access token
    const newAccessToken = generateAccessToken({ id: user.id, email: user.email })
    const newRefreshToken = generateRefreshToken({ id: user.id, email: user.email });

    // rotate refresh token
    const [updated] = await User.update(
        { refresh_token: newRefreshToken },
        { where: { id: user.id, refresh_token: refreshToken, is_active: true } }
    );
    if (updated !== 1) {
        const err = new Error('Invalid refresh token');
        err.errorCode = 'INVALID_REFRESH_TOKEN';
        err.statusCode = 401;
        throw err;
    }

    return { newAccessToken, newRefreshToken };

}




exports.forgotPasswordService = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();
    const startedAt = Date.now();
    const token = crypto.randomBytes(32).toString('hex');
    const digest = crypto.createHash('sha256').update(token).digest('hex');
    let recipientFound = false;
    try {
        await db.sequelize.transaction(async (transaction) => {
            const user = await User.findOne({
                where: { email: normalizedEmail }, transaction, lock: transaction.LOCK.UPDATE,
            });
            if (!user) return;
            recipientFound = true;
            await PasswordReset.destroy({ where: { email: normalizedEmail }, transaction });
            await PasswordReset.create({
                email: normalizedEmail, token: digest,
                expires_at: new Date(Date.now() + 15 * 60 * 1000),
            }, { transaction });
        });

        if (recipientFound) {
            const resetLink = new URL('/reset-password', env.FRONTEND_URL);
            resetLink.searchParams.set('token', token);
            try {
                await sendEmail({
                    to: normalizedEmail,
                    subject: 'Reset your password',
                    html: resetPasswordEmailTemplate(resetLink.toString()),
                });
            } catch {
                // Delivery errors must not reveal whether an account exists.
            }
        }
        return true;
    } finally {
        const remaining = 350 - (Date.now() - startedAt);
        if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
    }
};

function invalidResetToken() {
    const error = new Error('Invalid or expired reset link');
    error.errorCode = 'INVALID_RESET_TOKEN';
    error.statusCode = 400;
    return error;
}

function resetTokenDigest(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) throw invalidResetToken();
    return crypto.createHash('sha256').update(token).digest('hex');
}

exports.verifyPasswordResetTokenService = async (token) => {
    const digest = resetTokenDigest(token);
    const reset = await PasswordReset.findOne({ where: { token: digest } });
    if (!reset || reset.expires_at <= new Date()) throw invalidResetToken();
    const user = await User.findOne({ where: { email: reset.email }, attributes: ['id'] });
    if (!user) throw invalidResetToken();
    return true;
};

exports.resetPasswordService = async (token, newPassword) => {
    const digest = resetTokenDigest(token);
    return db.sequelize.transaction(async (transaction) => {
        const reset = await PasswordReset.findOne({ where: { token: digest }, transaction });
        if (!reset || reset.expires_at <= new Date()) throw invalidResetToken();

        const user = await User.findOne({
            where: { email: reset.email }, transaction, lock: transaction.LOCK.UPDATE,
        });
        if (!user) throw invalidResetToken();

        const claimed = await PasswordReset.destroy({
            where: { id: reset.id, token: digest, expires_at: { [Op.gt]: new Date() } },
            transaction,
        });
        if (claimed !== 1) throw invalidResetToken();

        user.password = await hashPassword(newPassword);
        user.refresh_token = null;
        await user.save({ transaction });
        await PasswordReset.destroy({ where: { email: reset.email }, transaction });
        return true;
    });
};



exports.changePasswordService = async (userId, oldPassword, newPassword) => {

    const transaction = await db.sequelize.transaction()

    try {
        //find user
        const user = await User.findByPk(userId, {
            attributes: ['id', 'password', 'refresh_token'],
            transaction,
            lock: transaction.LOCK.UPDATE
        })

        if (!user) {
            const err = new Error("User does not exist");
            err.errorCode = 'USER_NOTFOUND'
            err.statusCode = 404;
            throw err;
        }

        //check old pass is correct or not
        const isPasswordCorrect = await comparePassword(oldPassword, user.password);

        if (!isPasswordCorrect) {
            const err = new Error("Invalid old password");
            err.errorCode = 'INVALID_OLDPASSWORD'
            err.statusCode = 401;
            throw err;
        }

        if (await comparePassword(newPassword, user.password)) {
            const err = new Error('New password must be different from old password');
            err.statusCode = 400;
            throw err;
        }
        user.password = await hashPassword(newPassword)
        user.refresh_token = null;
        await user.save({ transaction })

        await transaction.commit();
        return true

    } catch (error) {
        if (transaction) {
            await transaction.rollback();
        }
        throw error;
    }

}



exports.getMeService = async (id) => {

    const user = await User.findByPk(id, {
        attributes: [
            "id",
            "email",
            "full_name",
            "role",
            "college_id",
        ],
    });

    if (!user) {
        const err = new Error("User not found");
        err.statusCode = 404;
        err.errorCode = 'USER_NOTFOUND';
        throw err;
    }

    return user;
};
