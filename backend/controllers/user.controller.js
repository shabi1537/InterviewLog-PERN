const { successResponse } = require('../utils/response.utils')

const { getUserProfileService,
    updateUserProfileService,
    getUserStatsService,
    changePasswordService,
    deactivateAccountService,
    deleteAccountService,
} = require('../services/user.service')


exports.getUserProfile = async (req, res, next) => {

    try {

        const userId = req.user.id

        const userProile = await getUserProfileService(userId)

        return successResponse(res, 200, 'User profile fetched', userProile)

    } catch (error) {
        next(error)
    }
}


exports.updateUserProfile = async (req, res, next) => {

    try {

        const userId = req.user.id

        Object.keys(req.body).forEach(key => {
            if (
                req.body[key] === "" ||
                req.body[key] === null ||
                req.body[key] === undefined
            ) {
                delete req.body[key];
            }
        });

        const fieldsToUpdate = req.body


        const updatedUser = await updateUserProfileService(userId, fieldsToUpdate)

        return successResponse(res, 200, 'User Profile updated successfully', updatedUser)

    } catch (error) {

        next(error)
    }
}


exports.getUserStats = async (req, res, next) => {

    try {

        const stats = await getUserStatsService(req.user.id)

        return successResponse(res, 200, 'User Stats Fetched', stats)

    } catch (error) {

        next(error)
    }
}


exports.changePassword = async (req, res, next) => {

    try {

        const { oldPassword, newPassword } = req.body

        await changePasswordService(req.user.id, oldPassword, newPassword);

        return successResponse(res, 200, 'Password changed successfully');

    } catch (error) {

        next(error)
    }
}


exports.deactivateAccount = async (req, res, next) => {

    try {
        const userId = req.user.id;
        const { password } = req.body;

        await deactivateAccountService(userId, password);

        // Clear cookies
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');

        return successResponse(res, 200, 'Account deactivated successfully');
    } catch (error) {
        next(error);
    }
};


exports.deleteAccount = async (req, res, next) => {

    try {

        const userId = req.user.id;
        const { password } = req.body;

        await deleteAccountService(userId, password)

        // Clear cookies
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');

        return successResponse(res, 200, 'Account deleted successfully');

    } catch (error) {

        next(error)
    }
}