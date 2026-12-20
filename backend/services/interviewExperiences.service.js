const { Op } = require('sequelize')
const db = require('../models')
const { encodeCursor, decodeCursor } = require('../utils/cursor.util')
const { uploadResume, cleanupResume, authorizedResumeUrl } = require('../utils/resumeStorage')
const { User, Interview, College } = db



exports.getMyInterviewExperiencesService = async (userId) => {

    // const user = await User.findByPk(userId);

    // if (!user) {
    //     throw new Error('User not found')
    // }

    const experiences = await Interview.findAll({ where: { user_id: userId, }, order: [['created_at', 'DESC']], })

    return experiences
}



exports.getSingleInterviewExperienceService = async (id, userId) => {

    const experience = await Interview.findOne({
        where: {
            id,
            user_id: userId, // OWNERSHIP CHECK
        },
    });

    if (!experience) {
        const error = new Error("Interview experience not found or access denied");
        error.statusCode = 404;
        throw error;
    }

    return { experience, isMine: true };
};



exports.createInterviewExperienceService = async (userId, exp, file) => {

    // 1. Get user to fetch college_id
    const user = await User.findByPk(userId);

    if (!user) {
        throw new Error("User not found");
    }

    const resume = file ? await uploadResume(file) : {};
    try {
        const experience = await Interview.create({
            title: exp.title,
            company_name: exp.company_name,
            role: exp.role,
            difficulty: exp.difficulty,
            job_type: exp.job_type,
            interview_date: exp.interview_date,
            description: exp.description,
            ...resume,
            user_id: user.id,
            college_id: user.college_id,
        });
        return experience;
    } catch (error) {
        if (resume.resume_public_id) await cleanupResume(resume.resume_public_id, 'create-failed');
        throw error;
    }
};



exports.deleteInterviewExperienceService = async (id, userId) => {

    // Find experience with ownership check
    const experience = await Interview.findOne({
        where: {
            id,
            user_id: userId,
        },
    });

    if (!experience) {
        const error = new Error("Interview experience not found or access denied");
        error.statusCode = 404;
        throw error;
    }

    // Delete
    await experience.destroy();
    if (experience.resume_public_id) await cleanupResume(experience.resume_public_id, 'interview-deleted');

    return true;

}




exports.updateInterviewExperienceService = async (id, userId, updateData, file) => {
    const editableFields = ['title', 'company_name', 'role', 'difficulty', 'job_type', 'interview_date', 'description'];
    const changes = Object.fromEntries(editableFields
        .filter((field) => updateData[field] !== undefined)
        .map((field) => [field, updateData[field]]));
    const removeResume = updateData.remove_resume === true || updateData.remove_resume === 'true';
    if (file && removeResume) {
        const error = new Error('Choose either resume replacement or removal');
        error.statusCode = 400;
        throw error;
    }
    if (Object.keys(changes).length === 0 && !file && !removeResume) {
        const error = new Error('No editable interview fields provided');
        error.statusCode = 400;
        throw error;
    }

    const attachmentChanged = Boolean(file || removeResume);
    const current = attachmentChanged ? await Interview.findOne({ where: { id, user_id: userId } }) : null;
    if (attachmentChanged && !current) {
        const error = new Error('Interview experience not found or access denied');
        error.statusCode = 404;
        throw error;
    }
    const resume = file ? await uploadResume(file) : {};
    const where = { id, user_id: userId };
    if (attachmentChanged) where.resume_public_id = current.resume_public_id || { [Op.is]: null };
    try {
        // Apply ownership and the re-review transition in one database write.
        const [updated, experiences] = await Interview.update({
            ...changes,
            ...(removeResume ? { resume_public_id: null, resume_filename: null, resume_size_bytes: null } : resume),
            status: 'PENDING',
            rejection_reason: null,
        }, { where, returning: true });
        if (!updated) {
            const error = new Error(attachmentChanged ? 'Resume changed during update' : 'Interview experience not found or access denied');
            error.statusCode = attachmentChanged ? 409 : 404;
            throw error;
        }
        if (attachmentChanged && current.resume_public_id) await cleanupResume(current.resume_public_id, 'resume-replaced-or-removed');
        return experiences[0];
    } catch (error) {
        if (resume.resume_public_id) await cleanupResume(resume.resume_public_id, 'update-failed');
        throw error;
    }
};

exports.getResumeAccessService = async (id, viewer, scope, download) => {
    const where = { id };
    if (scope === 'owner') where.user_id = viewer.id;
    else if (scope === 'college') {
        where.college_id = viewer.college_id;
        where.status = 'APPROVED';
    } else if (scope === 'adminPending' && viewer.role === 'ADMIN') where.status = 'PENDING';
    else {
        const error = new Error('Interview experience not found or access denied');
        error.statusCode = 404;
        throw error;
    }
    const experience = await Interview.findOne({ where, attributes: ['resume_public_id'] });
    if (!experience?.resume_public_id) {
        const error = new Error('Resume not found or access denied');
        error.statusCode = 404;
        throw error;
    }
    return authorizedResumeUrl(experience.resume_public_id, download);
};



exports.getMyCollegeInterviewExperiencesService = async (limit, cursor, collegeId) => {


    const safeLimit = Math.min(Math.max(limit || 10, 1), 50)
    const whereClause = {
        status: 'APPROVED',
        college_id: collegeId,
    }

    if (cursor) {

        const payload = decodeCursor(cursor)

        if (!payload.createdAt) {
            const error = new Error('Cursor missing createdAt')
            error.statusCode = 400
            throw error
        }

        const cursorDate = new Date(payload.createdAt)
        if (isNaN(cursorDate.getTime())) {
            const error = new Error('Invalid cursor createdAt')
            error.statusCode = 400
            throw error
        }

        whereClause.created_at = { [Op.lt]: cursorDate }
    }


    const experiences = await Interview.findAll({
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC']]
    })

    const hasNextPage = experiences.length > safeLimit
    if (hasNextPage) experiences.pop();

    const nextCursor = hasNextPage && experiences.length > 0 ?
        encodeCursor({ createdAt: experiences[experiences.length - 1].createdAt.toISOString() })
        : null


    return {
        experiences,
        pagination: {
            hasNextPage,
            safeLimit,
            nextCursor
        }
    }
};




exports.getSingleCollegeInterviewExperienceService = async (id, collegeId) => {

    const experience = await Interview.findOne({
        where: {
            id,
            college_id: collegeId,
            status: 'APPROVED', // only approved experiences are visible
        },
        include: [
            {
                model: User,
                as: 'user',
                attributes: ['id', 'full_name', 'email'],
            },
            {
                model: College,
                as: 'college',
                attributes: ['id', 'name'],
            },
        ],
    });

    if (!experience) {
        const error = new Error('Interview experience not found or access denied');
        error.statusCode = 404;
        throw error;
    }

    return experience;
};


