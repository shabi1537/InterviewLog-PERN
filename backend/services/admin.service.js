const { Op } = require('sequelize')
const db = require('../models')
const { User, College, Interview } = db

const { encodeCursor, decodeCursor } = require('../utils/cursor.util')

exports.getPendingExperiencesService = async (limit, cursor) => {

    console.log('limit -> ', limit, 'cursor -> ', cursor)

    const safeLimit = Math.min(Math.max(limit || 10, 1), 50)

    const whereClause = {
        status: 'PENDING',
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

    let experiences = await Interview.findAll({
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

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

}


exports.getApprovedExperiencesService = async (limit, cursor) => {

    const safeLimit = Math.min(Math.max(limit || 10, 1), 50)

    const whereClause = {
        status: "APPROVED"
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

    let experiences = await Interview.findAll({
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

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
}


exports.getRejectedExperiencesService = async (limit, cursor) => {

    const safeLimit = Math.min(Math.max(limit || 10, 1), 50);

    const whereClause = {
        status: 'REJECTED'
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

    let experiences = await Interview.findAll({
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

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
}


exports.getSinglePendingExperienceService = async (id) => {

    const experience = await Interview.findOne({
        where: {
            id,
            status: 'PENDING',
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

    return experience

}


exports.approveExperienceService = async (id) => {
    const [updated, experiences] = await Interview.update(
        { status: 'APPROVED' },
        { where: { id, status: 'PENDING' }, returning: true }
    );
    if (updated) return experiences[0];

    const experience = await Interview.findByPk(id);
    if (!experience) {
        const err = new Error('Interview experience not found');
        err.statusCode = 404;
        err.errorCode = 'EXPERIENCE_NOTFOUND'
        throw err;
    }

    const err = new Error('Interview experience already reviewed');
    err.statusCode = 400;
    err.errorCode = 'EXPERIENCE_REVIEWED';
    throw err;
};



exports.rejectExperienceService = async (id, reason) => {
    const [updated, experiences] = await Interview.update(
        { status: 'REJECTED', rejection_reason: reason },
        { where: { id, status: 'PENDING' }, returning: true }
    );
    if (updated) return experiences[0];

    const experience = await Interview.findByPk(id);
    if (!experience) {
        const error = new Error('Interview experience not found');
        error.statusCode = 404;
        error.errorCode = 'EXPERIENCE_NOTFOUND'
        throw error;
    }

    const error = new Error('Interview experience already reviewed');
    error.errorCode = 'EXPERIENCE_REVIEWED';
    error.statusCode = 400;
    throw error;
};



