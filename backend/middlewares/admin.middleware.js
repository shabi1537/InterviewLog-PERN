const {errorResponse} = require('../utils/response.utils')

exports.adminMiddleware = async (req, res, next) => {

    try {

        if(!req.user || req.user.role !== 'ADMIN'){

            return errorResponse(res, 403, 'Access denied: Admins only')
        }
        
        next()

    } catch (error) {
        return errorResponse(res, 500, 'Internal server error in admin middleware')
    }
}