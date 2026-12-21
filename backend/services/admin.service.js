const { Op, literal } = require('sequelize')
const db = require('../models')
const { User, College, Interview } = db

const { encodeCursor, decodeCursor } = require('../utils/cursor.util')

const ADMIN_USER_FIELDS = ['id', 'full_name', 'email', 'role', 'is_active', 'college_id', 'createdAt'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PRECISE_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;
const MODERATION_TIMESTAMP = literal(`to_char("created_at" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`);

const moderationCursor = (cursor) => {
    const payload = decodeCursor(cursor);
    const createdAt = payload.createdAt;
    if (typeof createdAt !== 'string' || !PRECISE_TIMESTAMP.test(createdAt) ||
        Number.isNaN(new Date(createdAt).getTime()) ||
        typeof payload.id !== 'string' || !UUID.test(payload.id)) {
        const error = new Error('Invalid moderation cursor');
        error.statusCode = 400;
        throw error;
    }
    return { createdAt, id: payload.id };
};

const exactTimestamp = (row) => row.get('cursor_created_at');
const hideCursorTimestamp = (rows) => rows.forEach(row => row.set('cursor_created_at', undefined));

exports.getAllUsersService = async (limit = 10, cursor) => {
    const where = {};
    if (cursor) {
        const payload = decodeCursor(cursor);
        const createdAt = new Date(payload.createdAt);
        if (!payload.createdAt || Number.isNaN(createdAt.getTime()) ||
            typeof payload.id !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.id)) {
            const error = new Error('Invalid user cursor');
            error.statusCode = 400;
            error.errorCode = 'INVALID_USER_CURSOR';
            throw error;
        }
        where[Op.or] = [
            { createdAt: { [Op.lt]: createdAt } },
            { createdAt, id: { [Op.lt]: payload.id } },
        ];
    }
    const rows = await User.findAll({
        attributes: ADMIN_USER_FIELDS,
        where,
        limit: limit + 1,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });
    const hasNextPage = rows.length > limit;
    const page = rows.slice(0, limit);
    const users = page.map((row) => Object.fromEntries(ADMIN_USER_FIELDS.map((field) => [
        field, typeof row.get === 'function' ? row.get(field) : row[field],
    ])));
    const last = page.at(-1);
    return {
        users,
        pagination: {
            hasNextPage,
            safeLimit: limit,
            nextCursor: hasNextPage && last
                ? encodeCursor({ createdAt: last.createdAt.toISOString(), id: last.id }) : null,
        },
    };
};

exports.getPendingExperiencesService = async (limit, cursor) => {

    const safeLimit = Math.min(Math.max(limit || 10, 1), 50)

    const whereClause = {
        status: 'PENDING',
    }

    if (cursor) {

        const { createdAt, id } = moderationCursor(cursor)
        whereClause[Op.or] = [
            { created_at: { [Op.lt]: createdAt } },
            { created_at: createdAt, id: { [Op.lt]: id } },
        ]

    }

    let experiences = await Interview.findAll({
        attributes: { include: [[MODERATION_TIMESTAMP, 'cursor_created_at']] },
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC'], ['id', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

    const nextCursor = hasNextPage && experiences.length > 0 ?
        encodeCursor({ createdAt: exactTimestamp(experiences[experiences.length - 1]),
            id: experiences[experiences.length - 1].id })
        : null


    hideCursorTimestamp(experiences)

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

        const { createdAt, id } = moderationCursor(cursor)
        whereClause[Op.or] = [
            { created_at: { [Op.lt]: createdAt } },
            { created_at: createdAt, id: { [Op.lt]: id } },
        ]

    }

    let experiences = await Interview.findAll({
        attributes: { include: [[MODERATION_TIMESTAMP, 'cursor_created_at']] },
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC'], ['id', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

    const nextCursor = hasNextPage && experiences.length > 0 ?
        encodeCursor({ createdAt: exactTimestamp(experiences[experiences.length - 1]),
            id: experiences[experiences.length - 1].id })
        : null


    hideCursorTimestamp(experiences)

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

        const { createdAt, id } = moderationCursor(cursor)
        whereClause[Op.or] = [
            { created_at: { [Op.lt]: createdAt } },
            { created_at: createdAt, id: { [Op.lt]: id } },
        ]

    }

    let experiences = await Interview.findAll({
        attributes: { include: [[MODERATION_TIMESTAMP, 'cursor_created_at']] },
        where: whereClause,
        limit: safeLimit + 1,
        order: [['created_at', 'DESC'], ['id', 'DESC']],
    })

    const hasNextPage = experiences.length > safeLimit

    if (hasNextPage) {
        experiences.pop()
    }

    const nextCursor = hasNextPage && experiences.length > 0 ?
        encodeCursor({ createdAt: exactTimestamp(experiences[experiences.length - 1]),
            id: experiences[experiences.length - 1].id })
        : null


    hideCursorTimestamp(experiences)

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



