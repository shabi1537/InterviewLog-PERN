const { verifyAccessToken } = require('../utils/jwt.util')
const { errorResponse } = require('../utils/response.utils')
const db = require('../models')
const { User } = db


exports.authMiddleware = async (req, res, next) => {

    try {

        console.log('Inside auth Middleware')
        // 1. Get access token from cookies
        const accessToken = req.cookies?.access_token;

        // 2. No token = not authenticated
        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "Access token missing",
                errorCode: "NO_ACCESS_TOKEN",
            });
        }

        // 3. Verify access token
        const decoded = verifyAccessToken(accessToken);   //here decoded contain payload which we've provided during creating token

        //check user account is activated or not
        const user = await User.findByPk(decoded.id);

        if (!user) {
            return errorResponse(res, 401, "User not found");
        }

        if (!user.is_active) {
            return errorResponse(res, 403, "Account is deactivated");
        }

        // 4. Attach user info to request
        req.user = {
            id: user.id,
            role: user.role,
            college_id: user.college_id,
        };

        // 5. Allow request to continue
        next();

    } catch (error) {

        //  Token expired
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Access token expired",
                errorCode: "TOKEN_EXPIRED",
            });
        }

        //  JWT invalid
        if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
            return res.status(401).json({
                success: false,
                message: "Invalid access token",
                errorCode: "INVALID_TOKEN",
            });
        }

        //  DB / SERVER ERROR 
        console.error("Auth Middleware Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }


};
