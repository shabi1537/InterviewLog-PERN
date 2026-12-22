const { listCollegesService } = require('../services/college.service');
const { successResponse } = require('../utils/response.utils');

exports.listColleges = async (req, res, next) => {
    try {
        
        return successResponse(res, 200, 'Colleges fetched', await listCollegesService(req.query));
    } catch (error) {
        if (/^(Invalid college search cursor|Use a search term)/.test(error.message))
            return res.status(400).json({ success: false, message: error.message });
        next(error);
    }
};
