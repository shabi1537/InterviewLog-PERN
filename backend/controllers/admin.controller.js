const { successResponse, errorResponse } = require('../utils/response.utils.js')

const { getPendingExperiencesService,
    getApprovedExperiencesService,
    getRejectedExperiencesService,
    approveExperienceService,
    getSinglePendingExperienceService,
    rejectExperienceService,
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

    } catch (error) {
        next(error)
    }
}