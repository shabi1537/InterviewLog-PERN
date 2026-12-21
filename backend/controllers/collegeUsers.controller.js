const { successResponse } = require("../utils/response.utils")
const {
    getMyCollegeUsersService,
    getSingleMyCollegeUserService,
} = require('../services/collegeUsers.service')



exports.getMyCollegeUsers = async (req, res, next) => {

    try {
        const { id: currentUserId, college_id } = req.user
        const { limit, offset } = req.query
        if ((limit !== undefined && (!/^\d+$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 51)) ||
            (offset !== undefined && (!/^\d+$/.test(String(offset)) || !Number.isSafeInteger(Number(offset))))) {
            const error = new Error('Invalid discovery pagination');
            error.statusCode = 400;
            throw error;
        }
        const users = await getMyCollegeUsersService(currentUserId, college_id, {
            ...(limit !== undefined ? { limit: Number(limit) } : {}),
            ...(offset !== undefined ? { offset: Number(offset) } : {}),
        })

        return successResponse(res, 200, 'College users fetched', users)

    } catch (error) {
        next(error)
    }
}

exports.getSingleMyCollegeUser = async (req, res, next) => {

    try {
        const { id: targetUserId } = req.params
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUserId)) {
            const error = new Error('Invalid user ID');
            error.statusCode = 400;
            throw error;
        }
        const { id: currentUserId, college_id } = req.user

        const result = await getSingleMyCollegeUserService(targetUserId, college_id, currentUserId)

        return successResponse(res, 200, 'College User fetched', result)

    } catch (error) {
        next(error)
    }
}
