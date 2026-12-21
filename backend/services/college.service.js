const { Op } = require('sequelize');
const { College } = require('../models');

const encode = (row) => Buffer.from(JSON.stringify([row.name, row.id])).toString('base64url');
function decode(value) {
    try {
        if (typeof value !== 'string' || value.length > 1000) throw new Error();
        const pair = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
        if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string' ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pair[1])) throw new Error();
        return pair;
    } catch { throw new Error('Invalid college search cursor'); }
}

function parseSearch(input) {
    const q = String(input.q ?? '').trim();
    const state = String(input.state ?? '').trim();
    const district = String(input.district ?? '').trim();
    const limit = input.limit === undefined ? 20 : Number(input.limit);
    if ([q, state, district].some((part) => part.length > 100 || (part.length > 0 && part.length < 2)) ||
        !Number.isInteger(limit) || limit < 1 || limit > 30 || (!q && !state && !district))
        throw new Error('Use a search term or state/district filter and a limit from 1 to 30');
    return { q, state, district, limit,
        cursor: input.cursor === undefined ? null : decode(input.cursor) };
}

function like(value) { return `%${value.replace(/[\\%_]/g, '\\$&')}%`; }

exports.listCollegesService = async (input) => {
    const { q, state, district, limit, cursor } = parseSearch(input);
    const conditions = [
        { aishe_code: { [Op.ne]: null }, institution_category: { [Op.in]: ['colleges', 'universities'] } },
    ];
    if (q) conditions.push({ [Op.or]: ['name', 'state_name', 'district_name'].map(
        (field) => ({ [field]: { [Op.iLike]: like(q) } })) });
    if (state) conditions.push({ state_name: { [Op.iLike]: like(state) } });
    if (district) conditions.push({ district_name: { [Op.iLike]: like(district) } });
    if (cursor) conditions.push({ [Op.or]: [
        { name: { [Op.gt]: cursor[0] } }, { name: cursor[0], id: { [Op.gt]: cursor[1] } },
    ] });
    const rows = await College.findAll({
        where: { [Op.and]: conditions },
        attributes: ['id', 'name', 'state_name', 'district_name', 'institution_category'],
        order: [['name', 'ASC'], ['id', 'ASC']], limit: limit + 1,
    });
    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);
    return { items: page, hasMore, nextCursor: hasMore ? encode(page.at(-1)) : null };
};

exports.parseSearch = parseSearch;
