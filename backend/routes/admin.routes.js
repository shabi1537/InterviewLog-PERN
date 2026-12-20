const express = require('express')
const adminRouter = express.Router()

const { authMiddleware } = require('../middlewares/auth.middleware')
const { adminMiddleware } = require('../middlewares/admin.middleware')
const { validateInterviewId } = require('../middlewares/interviewId.middleware')
const { validate } = require('../middlewares/validate.middleware')
const { rejectExperienceSchema } = require('../validations/adminInterview.validation')
const { getAdminPendingResume } = require('../controllers/interviewExperiences.controller')
const { getPendingExperiences,
    getApprovedExperiences,
    getRejectedExperiences,
    approveExperience,
    getSinglePendingExperience,
    rejectExperience,
    getAllUsers } = require('../controllers/admin.controller')

// All routes here are protected by auth + admin middleware
adminRouter.use(authMiddleware, adminMiddleware)
adminRouter.param('id', validateInterviewId)

// GET pending interview experiences
adminRouter.get('/interviews/pending', getPendingExperiences)
adminRouter.get('/interviews/approved', getApprovedExperiences)
adminRouter.get('/interviews/rejected', getRejectedExperiences)
adminRouter.get('/interviews/pending/:id', getSinglePendingExperience)
adminRouter.get('/interviews/pending/:id/resume', getAdminPendingResume)

// PATCH approve an experience
adminRouter.patch('/interviews/:id/approve', approveExperience)
adminRouter.patch('/interviews/:id/reject', validate(rejectExperienceSchema), rejectExperience)

adminRouter.get('/users', getAllUsers)

module.exports = adminRouter
