const crypto = require('crypto')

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

    email = email.toLowerCase();


    const transaction = await db.sequelize.transaction()

    try {
        // 1- Always respond success (prevent email enumeration)
        const user = await User.findOne({ where: { email }, transaction });

        if (!user) {
            const err = new Error("User does not exist");
            err.errorCode = 'USER_NOTFOUND'
            err.statusCode = 404;
            throw err;
        }


        // 2- Remove old reset tokens
        await PasswordReset.destroy({ where: { email }, transaction });

        // 3- Generate token
        const token = crypto.randomBytes(32).toString("hex");

        // 4- Expiry (15 min)
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // 5- Save reset request
        await PasswordReset.create({
            email,
            token,
            expires_at: expiresAt,
        }, { transaction });

        await transaction.commit()

        // 6- Send email
        const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

        await sendEmail({
            to: email,
            subject: "Reset your password",
            html: resetPasswordEmailTemplate(resetLink),
        });


        return true;

    } catch (error) {
        await transaction.rollback()
        throw error
    }




};






exports.resetPasswordService = async (token, newPassword) => {

    if (!token) {
        const err = new Error("Reset token missing");
        err.errorCode = 'RESET_TOKEN_MISSING'
        err.statusCode = 400;
        throw err;
    }

    const transaction = await db.sequelize.transaction();

    try {
        // 1- Find reset request
        const reset = await PasswordReset.findOne({ where: { token }, transaction });

        if (!reset) {
            const err = new Error("Invalid or expired reset link");
            err.errorCode = 'INVALID_RESET_TOKEN'
            err.statusCode = 400;
            throw err;
        }

        // 2- Check expiry
        if (reset.expires_at < new Date()) {
            await reset.destroy({ transaction });
            const err = new Error("Reset link expired");
            err.errorCode = 'RESET_LINK_EXPIRED'
            err.statusCode = 400;
            throw err;
        }

        // 3- Find user
        const user = await User.findOne({ where: { email: reset.email }, transaction });

        if (!user) {
            await reset.destroy({ transaction });
            const err = new Error("User not found");
            err.errorCode = 'USER_NOTFOUND'
            err.statusCode = 404;
            throw err;
        }

        // 4- Update password
        user.password = await hashPassword(newPassword);
        user.refresh_token = null; // invalidate sessions
        await user.save({ transaction });

        // 5- Delete token (single-use)
        await reset.destroy({ transaction });

        await transaction.commit();
        return true;

    } catch (error) {
        await transaction.rollback();
        throw error;
    }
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
