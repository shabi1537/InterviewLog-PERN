const { Op } = require('sequelize')
const db = require('../models')
const { encodeCursor, decodeCursor } = require('../utils/cursor.util')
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

    console.log('exppppppp', experience)

    if (!experience) {
        const error = new Error("Interview experience not found or access denied");
        error.statusCode = 404;
        throw error;
    }

    return { experience, isMine: true };
};



exports.createInterviewExperienceService = async (userId, exp) => {

    // 1. Get user to fetch college_id
    const user = await User.findByPk(userId);

    if (!user) {
        throw new Error("User not found");
    }

    // 2. Create interview exp
    const experience = await Interview.create({
        title: exp.title,
        company_name: exp.company_name,
        role: exp.role,
        difficulty: exp.difficulty,
        job_type: exp.job_type,
        interview_date: exp.interview_date,
        description: exp.description,

        user_id: user.id,
        college_id: user.college_id
    });

    return experience;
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

    return true;

}




exports.updateInterviewExperienceService = async (id, userId, updateData) => {

    // 1- Find experience + ownership check
    const experience = await Interview.findOne({ where: { id, user_id: userId } });

    if (!experience) {
        const error = new Error("Interview experience not found or access denied");
        error.statusCode = 404;
        throw error;
    }

    // 2- Update only provided fields
    await experience.update(updateData);

    return experience;
};



exports.getMyCollegeInterviewExperiencesService = async (limit, cursor, collegeId) => {


    const safeLimit = Math.min(Math.max(limit || 10, 1), 50)
    const whereClause = {
        status: 'PENDING',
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


