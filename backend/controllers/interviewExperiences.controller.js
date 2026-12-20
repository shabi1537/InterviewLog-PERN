const { successResponse } = require('../utils/response.utils')
const {
    createInterviewExperienceService,
    getMyInterviewExperiencesService,
    getSingleInterviewExperienceService,
    deleteInterviewExperienceService,
    updateInterviewExperienceService,
    getMyCollegeInterviewExperiencesService,
    getSingleCollegeInterviewExperienceService,
    getResumeAccessService } = require('../services/interviewExperiences.service')



exports.getMyInterviewExperiences = async (req, res, next) => {

    try {

        const userId = req.user.id

        const experiences = await getMyInterviewExperiencesService(userId)

        return successResponse(res, 200, 'Fetched your interview experiences', experiences)

    } catch (error) {
        next(error)
    }
}


exports.getSingleInterviewExperience = async (req, res, next) => {

    try {

        const userId = req.user.id
        const { id } = req.params

        const experience = await getSingleInterviewExperienceService(id, userId)

        return successResponse(res, 200, 'My Interview experience fetched', experience)

    } catch (error) {
        next(error)
    }
}


exports.createInterviewExperience = async (req, res, next) => {


    try {

        const userId = req.user.id

        const experience = await createInterviewExperienceService(userId, req.body, req.file)

        return successResponse(res, 201, 'Interview experience posted', experience)

    } catch (error) {
        next(error)
    }
}


exports.deleteInterviewExperience = async (req, res, next) => {

    console.log('in delete controller')

    try {
        const userId = req.user.id
        const { id } = req.params

        await deleteInterviewExperienceService(id, userId)

        return successResponse(res, 200, 'Interview experience deleted successfully')

    } catch (error) {
        next(error)
    }
}


exports.updateInterviewExperience = async (req, res, next) => {


    try {
        
        const userId = req.user.id
        const {id} = req.params

        const updatedExperience = await updateInterviewExperienceService(id, userId, req.body, req.file)

        return successResponse(res, 200, 'Interview experience updated', updatedExperience)
    } catch (error) {
        next(error)
    }
}



exports.getMyCollegeInterviewExperiences = async (req, res, next) => {

    try {

        const cursor = req.query.cursor
        const limit = Number(req.query.limit) || 10
        const collegeId = req.user.college_id
        const result = await getMyCollegeInterviewExperiencesService(limit, cursor, collegeId)

        return successResponse(res, 200, 'College interview experiences fetched', result)

    } catch (error) {
        next(error)
    }
}


exports.getSingleCollegeInterviewExperience = async (req, res, next) => {

    try {
        const collegeId = req.user.college_id; // get user's college
        const { id } = req.params;

        const experience = await getSingleCollegeInterviewExperienceService(id, collegeId);

        return successResponse(res, 200, 'College interview experience fetched', experience);
    } catch (error) {
        next(error);
    }
};

const resumeAccess = (scope) => async (req, res, next) => {
    try {
        const url = await getResumeAccessService(req.params.id, req.user, scope, req.query.download === '1');
        res.set('Cache-Control', 'private, no-store');
        res.set('Referrer-Policy', 'no-referrer');
        return res.redirect(302, url);
    } catch (error) {
        next(error);
    }
};

exports.getOwnerResume = resumeAccess('owner');
exports.getCollegeResume = resumeAccess('college');
exports.getAdminPendingResume = resumeAccess('adminPending');
