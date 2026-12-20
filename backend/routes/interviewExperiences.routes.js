const express = require('express')
const interviewExperiencesRouter = express.Router()

//middlewares
const { validate } = require('../middlewares/validate.middleware')
const { authMiddleware } = require('../middlewares/auth.middleware')
const { validateInterviewId } = require('../middlewares/interviewId.middleware')
const { optionalResumeUpload } = require('../middlewares/resumeUpload.middleware')

//controllers
const { createInterviewExperience,
    getMyInterviewExperiences,
    deleteInterviewExperience,
    getSingleInterviewExperience,
    updateInterviewExperience,
    getMyCollegeInterviewExperiences,
    getSingleCollegeInterviewExperience,
    getOwnerResume,
    getCollegeResume } = require('../controllers/interviewExperiences.controller')

//validators
const { createExperienceSchema, updateExperienceSchema } = require('../validations/interviewExperiences.validation')


//routes

interviewExperiencesRouter.use(authMiddleware)
interviewExperiencesRouter.param('id', validateInterviewId)

interviewExperiencesRouter.get('/', getMyInterviewExperiences)
interviewExperiencesRouter.get('/college', getMyCollegeInterviewExperiences)
interviewExperiencesRouter.get('/college/:id', getSingleCollegeInterviewExperience)
interviewExperiencesRouter.get('/college/:id/resume', getCollegeResume)
interviewExperiencesRouter.get('/:id', getSingleInterviewExperience)
interviewExperiencesRouter.get('/:id/resume', getOwnerResume)

interviewExperiencesRouter.post('/', optionalResumeUpload, validate(createExperienceSchema), createInterviewExperience)
interviewExperiencesRouter.delete('/:id', deleteInterviewExperience)
interviewExperiencesRouter.patch('/:id', optionalResumeUpload, validate(updateExperienceSchema), updateInterviewExperience)


module.exports = interviewExperiencesRouter

