const { successResponse } = require("../utils/response.utils")
const {
    getMyCollegeUsersService,
    getSingleMyCollegeUserService,
} = require('../services/collegeUsers.service')



exports.getMyCollegeUsers = async (req, res, next) => {

    console.log('in getMyCollegeUsers')

    try {
        const { id: currentUserId, college_id } = req.user

        const users = await getMyCollegeUsersService(currentUserId, college_id)

        return successResponse(res, 200, 'College users fetched', users)

    } catch (error) {
        next(error)
    }
}

exports.getSingleMyCollegeUser = async (req, res, next) => {

    console.log('in getSingleMyCollegeUser')

    try {
        const { id: targetUserId } = req.params
        const { id: currentUserId, college_id } = req.user

        const result = await getSingleMyCollegeUserService(targetUserId, college_id, currentUserId)

        return successResponse(res, 200, 'College User fetched', result)

    } catch (error) {
        next(error)
    }
}
