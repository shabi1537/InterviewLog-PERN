const db = require('../models')
const { User } = db

const { signupService,
    loginService,
    refreshService,
    verifyEmailService,
    forgotPasswordService,
    resetPasswordService,
    resendEmailService,
    getMeService,
    changePasswordService } = require('../services/auth.service')

const { successResponse, errorResponse } = require('../utils/response.utils.js')



exports.signup = async (req, res, next) => {

    try {
        await signupService(req.body);

        return successResponse(res, 201, "Account created");
        // return successResponse(res, 201, "Verification email sent. Please check your inbox.");

    } catch (error) {
        next(error);
    }
};



exports.verifyEmail = async (req, res, next) => {

    try {
        const { token } = req.query;

        await verifyEmailService(token);

        return successResponse(res, 200, "Email verified successfully. Please login to continue.");

    } catch (error) {
        next(error);
    }
};


// exports.resendEmail = async (res, req, next) => {

//     try {

//         await resendEmailService()

//         return successResponse(res, 201, "Verification email sent again. Please check your inbox.")
//     } catch (error) {
//         next(error)
//     }
// }




exports.login = async (req, res, next) => {

    console.log('login', req.body)

    try {
        const { email, password } = req.body

        const { user, accessToken, refreshToken } = await loginService({ email, password })

        res.cookie("access_token", accessToken, {
            httpOnly: true,
            secure: false,
            sameSite: "strict",
            maxAge: 15 * 60 * 1000
        });

        res.cookie("refresh_token", refreshToken, {
            httpOnly: true,
            secure: false,
            sameSite: "strict",
            maxAge: 15 * 24 * 60 * 60 * 1000
        });

        return successResponse(res, 200, 'Login Successful', {
            id: user.id,
            email: user.email,
            role: user.role,
        })
    }
    catch (error) {

        next(error)
    }
}



exports.logout = async (req, res, next) => {

    const refreshToken = req.cookies?.refresh_token;

    if (refreshToken) {
        await User.update(
            { refresh_token: null },
            { where: { refresh_token: refreshToken } }
        );
    }

    res.clearCookie("access_token");
    res.clearCookie("refresh_token");

    return successResponse(res, 200, "Logged out successfully");
};




exports.refresh = async (req, res, next) => {

    try {
        const refreshToken = req.cookies?.refresh_token

        const { newAccessToken, newRefreshToken } = await refreshService(refreshToken);

        // send new access token cookie
        res.cookie('access_token', newAccessToken, {
            httpOnly: true,
            secure: false,
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000,
        })

        // send new refresh token cookie
        res.cookie("refresh_token", newRefreshToken, {
            httpOnly: true,
            secure: false,
            sameSite: "strict",
            maxAge: 15 * 24 * 60 * 60 * 1000
        });


        return successResponse(res, 200, 'Access token refreshed"')

    } catch (error) {
        next(error)
    }
}



exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        await forgotPasswordService(email);

        return successResponse(res, 200, "A reset link has been sent.");
    } catch (error) {
        next(error);
    }
};

exports.resetPassword = async (req, res, next) => {
    try {
        const { token } = req.query;
        const { newPassword } = req.body;

        await resetPasswordService(token, newPassword);

        return successResponse(
            res,
            200,
            "Password reset successful. Please login."
        );
    } catch (error) {
        next(error);
    }
};


exports.changePassword = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { oldPassword, newPassword } = req.body;

        await changePasswordService(userId, oldPassword, newPassword);

        return successResponse(
            res,
            200,
            "Password changed successfully."
        );
    } catch (error) {
        next(error);
    }
};


exports.getMe = async (req, res, next) => {
    console.log('in auth getMe controller')
    try {
        const id = req.user.id;

        const user = await getMeService(id);

        return successResponse(res, 200, "User profile fetched", user);

    } catch (error) {
        next(error);
    }
};




// else if(ClientID == 11429) {
//     if (branchId == 8) {
//         result = await erpCommonService.getDummyInvoiceForGoodyearByShabi(bodyParam);
//     }
//     else {
//         result = { status: false, message: "Client with branch not found." };
//     }
// }

// {
//   "type": 0,
//   "ClientID": 11429,
//   "branchId": 8,
//   "formid": 76,
//   "formatName": "TAX INVOICE",
//   "invoiceDetails": {
//     "invoiceQRCode": "sdgvdfgdfgd"
//   },
//   "isMultiPageHeader": true
// }
