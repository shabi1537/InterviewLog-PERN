const db = require('../models')
const { User, College, Interview } = db

const { hashPassword, comparePassword } = require('../utils/password.utils')

exports.getUserProfileService = async (id) => {

    const userProile = await User.findByPk(id, {
        attributes: [
            'id', 'full_name', 'email', 'branch', 'stream', 'start_date', 'end_date', 'role', 'avatar_key'
        ],
        include: [
            {
                model: College,
                as: 'college',
                attributes: ['id', 'name', 'state_name', 'district_name', 'institution_category']
            }
        ],
    })

    if (!userProile) {
        const err = new Error('User not found')
        err.statusCode = 400
        throw err
    }


    return userProile
}



exports.updateUserProfileService = async (userId, fieldsToUpdate) => {

    const user = await User.findByPk(userId)

    if (!user) {
        const err = new Error('User not found')
        err.statusCode = 400
        throw err
    }
    
    const allowedField = ['full_name', 'branch', 'stream', 'start_date', 'end_date', 'avatar_key',]

    const filteredData = {}

    allowedField.forEach((field) => {
        if (fieldsToUpdate[field] != undefined) {
            filteredData[field] = fieldsToUpdate[field]
        }
    })

    if (filteredData.avatar_key) {
        filteredData.avatar_type = 'PRESET';
    }

    const current = user.get({ plain: true })
    const startYear = Number(filteredData.start_date ?? current.start_date)
    const endYear = Number(filteredData.end_date ?? current.end_date)
    if (!Number.isInteger(startYear) || !Number.isInteger(endYear) || endYear < startYear + 2) {
        const err = new Error('End year must be at least two years after start year')
        err.statusCode = 400
        throw err
    }

    await user.update(filteredData)

    const profile = user.get({ plain: true })
    const safeFields = [
        'id', 'full_name', 'email', 'start_date', 'end_date',
        'branch', 'stream', 'role', 'college_id', 'is_active',
        'avatar_type', 'avatar_key',
    ]
    return Object.fromEntries(safeFields.map(field => [field, profile[field]]))

}


exports.getUserStatsService = async (userId) => {

    const user = await User.findByPk(userId)

    if (!user) {
        const err = new Error('User not found')
        err.statusCode = 400
        throw err
    }

    const total = await Interview.count({ where: { user_id: userId } });
    const approved = await Interview.count({ where: { user_id: userId, status: 'APPROVED' } });
    const pending = await Interview.count({ where: { user_id: userId, status: 'PENDING' } });
    const rejected = await Interview.count({ where: { user_id: userId, status: 'REJECTED' } });

    return { total, approved, pending, rejected };
}




exports.changePasswordService = async (userId, currentPassword, newPassword) => {

    const user = await User.findByPk(userId);

    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    // 1- Verify current password
    const isMatch = await comparePassword(currentPassword, user.password);

    if (!isMatch) {
        const error = new Error('Current password is incorrect');
        error.statusCode = 401;
        error.errorCode = 'INCORRECT_PASSWORD'
        throw error;
    }

    // 2- Prevent same password
    const isSame = await comparePassword(newPassword, user.password);
    if (isSame) {
        const error = new Error('New password must be different from old password');
        error.statusCode = 400;
        throw error;
    }

    // 3- Hash & save new password
    const hashedPassword = await hashPassword(newPassword);
    user.password = hashedPassword;

    // 4- Optional: invalidate refresh token
    user.refresh_token = null;

    await user.save();

    return true;
};



exports.deactivateAccountService = async (userId, password) => {

    const user = await User.findByPk(userId);

    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    // Verify password
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
        const error = new Error('Incorrect password');
        error.statusCode = 401;
        error.errorCode = 'INCORRECT_PASSWORD'
        throw error;
    }

    // Deactivate account
    user.is_active = false;
    user.refresh_token = null;

    await user.save();

    return true;
}


exports.deleteAccountService = async (userId, password) => {

    //1- Find user exist or not
    const user = await User.findByPk(userId);

    if (!user) {
        const error = new Error('User not found');
        error.statusCode = 404;
        throw error;
    }

    // 2-Verify password
    const isMatch = await comparePassword(password, user.password);
    
    if (!isMatch) {
        const error = new Error('Incorrect password');
        error.statusCode = 401;
        error.errorCode = 'INCORRECT_PASSWORD'
        throw error;
    }

    user.refresh_token = null;
    await user.destroy()

    return true
}
