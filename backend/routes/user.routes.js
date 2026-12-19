const express = require('express')
const userRouter = express.Router()

///middlewares
const { authMiddleware } = require('../middlewares/auth.middleware')
const { validate } = require('../middlewares/validate.middleware')

//validators
const { updateUserSchema,
    changePasswordSchema,
    deactivateAccountSchema,
    deleteAccountSchema } = require('../validations/user.validation')

//controllers
const { getUserProfile,
    getUserStats,
    updateUserProfile,
    changePassword,
    deactivateAccount,
deleteAccount } = require('../controllers/user.controller')


//routes

userRouter.use(authMiddleware)

userRouter.get('/me', getUserProfile)
userRouter.get('/me/stats', getUserStats)
userRouter.patch('/me', validate(updateUserSchema), updateUserProfile)
userRouter.patch('/me/change-password', validate(changePasswordSchema), changePassword)
userRouter.patch('/me/deactivate', validate(deactivateAccountSchema), deactivateAccount)
userRouter.delete('/me/delete', validate(deleteAccountSchema), deleteAccount)


module.exports = userRouter