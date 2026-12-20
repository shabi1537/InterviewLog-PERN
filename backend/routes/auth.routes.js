const express = require('express')
const authRouter = express.Router()

const { signup, login, logout, refresh, verifyEmail, resendEmail, forgotPassword, resetPassword, getMe, changePassword } = require('../controllers/auth.controller')
const { validate } = require('../middlewares/validate.middleware')
const { authMiddleware } = require('../middlewares/auth.middleware')
const { recoveryRateLimit } = require('../middlewares/recoveryRateLimit.middleware')

const { signupSchema, loginSchema, resendEmailSchema } = require('../validations/auth.validation')
const {forgotPasswordSchema, resetPasswordSchema} = require('../validations/passwordReset.validation')
const { changePasswordSchema } = require('../validations/changePassword.validation')

authRouter.post('/signup', validate(signupSchema), signup)
authRouter.post('/login', validate(loginSchema), login)
authRouter.post('/logout', logout)
authRouter.post("/forgot-password", recoveryRateLimit, validate(forgotPasswordSchema), forgotPassword);
authRouter.post("/reset-password", validate(resetPasswordSchema), resetPassword);
authRouter.post('/change-password', authMiddleware, validate(changePasswordSchema), changePassword)
authRouter.get('/me', authMiddleware, getMe)


authRouter.post("/refresh", refresh);
authRouter.get("/verify-email", verifyEmail);
authRouter.post('/resend-email', recoveryRateLimit, validate(resendEmailSchema), resendEmail)


module.exports = authRouter
