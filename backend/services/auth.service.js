const crypto = require('crypto')
const { Op } = require('sequelize')
const { env } = require('../config/env')

const db = require('../models');
const { User, College, EmailVerification, PasswordReset } = db;

const { hashPassword, comparePassword } = require('../utils/password.utils');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt.util');
const { sendEmail } = require("../utils/email.util");
const { verificationEmailTemplate, resetPasswordEmailTemplate } = require("../utils/emailTemplates");


//Services


// exports.signupService = async (userData) => {

//     const email = userData.email.toLowerCase();

//     const transaction = await db.sequelize.transaction();

//     try {
//         // 1- Checking if user already exists
//         const existingUser = await User.findOne({
//             where: { email },
//             transaction
//         });

//         if (existingUser) {
//             const err = new Error("Account already exists. Please log in.");
//             err.errorCode = 'USER_EXIST';
//             err.statusCode = 400;
//             throw err;
//         }

//         // 2- Remove old pending verification (if any)
//         await EmailVerification.destroy({
//             where: { email },
//             transaction
//         });

//         // 3- Generate secure token
//         const token = crypto.randomBytes(32).toString("hex");

//         // 4- Hash password
//         const hashedPassword = await hashPassword(userData.password);

//         // 5- Set expiry (15 minutes)
//         const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

//         // 6- Store verification data
//         await EmailVerification.create({
//             email,
//             token,
//             expires_at: expiresAt,
//             full_name: userData.full_name,
//             password: hashedPassword,
//             branch: userData.branch,
//             stream: userData.stream,
//             start_date: userData.start_date,
//             end_date: userData.end_date,
//             college_name: userData.college_name,
//             avatar_key: userData.avatar_key
//         }, { transaction });

//         await transaction.commit();

//         // 7- Email sending (outside transaction)
//         const verifyLink = `http://localhost:5173/verify-email?token=${token}`;

//         await sendEmail({
//             to: email,
//             subject: "Verify your email address",
//             html: verificationEmailTemplate(verifyLink),
//         });

//         return true;

//     } catch (error) {
//         await transaction.rollback();
//         throw error;
//     }
// };



exports.signupService = async (userData) => {
    const email = userData.email.toLowerCase();
    const transaction = await db.sequelize.transaction();

    try {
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

        let college = await College.findOne({
            where: { name: userData.college_name },
            transaction
        });

        if (!college) {
            college = await College.create(
                { name: userData.college_name },
                { transaction }
            );
        }

        //  HASH PASSWORD HERE
        const hashedPassword = await hashPassword(userData.password);

        await User.create({
            full_name: userData.full_name,
            email,
            password: hashedPassword, // hashed
            branch: userData.branch,
            stream: userData.stream,
            start_date: userData.start_date,
            end_date: userData.end_date,
            college_id: college.id,
            role: "USER",
            avatar_type: "PRESET",
            avatar_key: userData.avatar_key,
        }, { transaction });

        await transaction.commit();
        return true;

    } catch (error) {
        await transaction.rollback();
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

    const transaction = await db.sequelize.transaction();

    try {
        // 1- Find verification record
        const verification = await EmailVerification.findOne({
            where: { token },
            transaction
        });

        if (!verification) {
            const err = new Error("Invalid or already used verification link");
            err.errorCode = 'INVALID_VERIFICATION_TOKEN';
            err.statusCode = 400;
            throw err;
        }

        // 2- Check expiry
        if (verification.expires_at < new Date()) {
            await verification.destroy({ transaction });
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
            await verification.destroy({ transaction });
            const err = new Error("Account already verified. Please login.");
            err.errorCode = 'USER_EXIST';
            err.statusCode = 400;
            throw err;
        }

        // 4- Resolve college
        let college = await College.findOne({
            where: { name: verification.college_name },
            transaction
        });

        if (!college) {
            college = await College.create(
                { name: verification.college_name },
                { transaction }
            );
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




/*todo
exports.resendEmailService = async () => {


}*/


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
            attributes: ['password'],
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

        user.password = await hashPassword(newPassword)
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
