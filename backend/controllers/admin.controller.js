const { successResponse, errorResponse } = require('../utils/response.utils.js')

const { getPendingExperiencesService,
    getApprovedExperiencesService,
    getRejectedExperiencesService,
    approveExperienceService,
    getSinglePendingExperienceService,
    rejectExperienceService,
    getAllUsersService,
} = require('../services/admin.service.js')



exports.getPendingExperiences = async (req, res, next) => {

    try {
        const limit = Number(req.query.limit)
        const cursor = req.query.cursor
        const experiences = await getPendingExperiencesService(limit, cursor)

        return successResponse(res, 200, 'Pending interview experiences fetched', experiences);

    } catch (error) {
        next(error)
    }
}


exports.getApprovedExperiences = async (req, res, next) => {
    try {

        const limit = Number(req.query.limit)
        const cursor = req.query.cursor
        const approvedExperiences = await getApprovedExperiencesService(limit, cursor)

        return successResponse(res, 200, 'Approved interview experiences fetched', approvedExperiences)

    } catch (error) {
        next(error)
    }
}


exports.getRejectedExperiences = async (req, res, next) => {
    try {

        const limit = Number(req.query.limit)
        const cursor = req.query.cursor
        const rejectedExperiences = await getRejectedExperiencesService(limit, cursor)

        return successResponse(res, 200, 'Rejected interview experiences fetched', rejectedExperiences)

    } catch (error) {
        next(error)
    }
}




exports.getSinglePendingExperience = async (req, res, next) => {

    try {

        const { id } = req.params

        const experience = await getSinglePendingExperienceService(id)

        return successResponse(res, 200, 'Pending interview experience fetched', experience)

    } catch (error) {
        next(error)
    }
}



exports.approveExperience = async (req, res, next) => {

    try {
        const { id } = req.params;

        await approveExperienceService(id);

        return successResponse(res, 200, 'Interview experience approved successfully');

    } catch (error) {

        next(error);
    }
};

exports.rejectExperience = async (req, res, next) => {

    try {

        const { id } = req.params
        const { reason } = req.body

        await rejectExperienceService(id, reason)

        return successResponse(res, 200, 'Interview experience rejected successfully')

    } catch (error) {
        next(error)
    }
}


exports.getAllUsers = async (req, res, next) => {

    try {
        const keys = Object.keys(req.query);
        const rawLimit = req.query.limit;
        if (keys.some((key) => !['limit', 'cursor'].includes(key)) ||
            (rawLimit !== undefined && (typeof rawLimit !== 'string' || !/^\d+$/.test(rawLimit) ||
                Number(rawLimit) < 1 || Number(rawLimit) > 50)) ||
            (req.query.cursor !== undefined &&
                (typeof req.query.cursor !== 'string' || req.query.cursor.length === 0 || req.query.cursor.length > 512))) {
            const error = new Error('Invalid user list query');
            error.statusCode = 400;
            error.errorCode = 'INVALID_USER_QUERY';
            throw error;
        }
        const users = await getAllUsersService(rawLimit === undefined ? 10 : Number(rawLimit), req.query.cursor);
        return successResponse(res, 200, 'Users fetched', users);
    } catch (error) {
        next(error)
    }
}
