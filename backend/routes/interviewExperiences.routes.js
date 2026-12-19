const express = require('express')
const interviewExperiencesRouter = express.Router()

//middlewares
const { validate } = require('../middlewares/validate.middleware')
const { authMiddleware } = require('../middlewares/auth.middleware')
const { validateInterviewId } = require('../middlewares/interviewId.middleware')

//controllers
const { createInterviewExperience,
    getMyInterviewExperiences,
    deleteInterviewExperience,
    getSingleInterviewExperience,
    updateInterviewExperience,
    getMyCollegeInterviewExperiences,
    getSingleCollegeInterviewExperience } = require('../controllers/interviewExperiences.controller')

//validators
const { createExperienceSchema, updateExperienceSchema } = require('../validations/interviewExperiences.validation')


//routes

interviewExperiencesRouter.use(authMiddleware)
interviewExperiencesRouter.param('id', validateInterviewId)

interviewExperiencesRouter.get('/', getMyInterviewExperiences)
interviewExperiencesRouter.get('/college', getMyCollegeInterviewExperiences)
interviewExperiencesRouter.get('/college/:id', getSingleCollegeInterviewExperience)
interviewExperiencesRouter.get('/:id', getSingleInterviewExperience)

interviewExperiencesRouter.post('/', validate(createExperienceSchema), createInterviewExperience)
interviewExperiencesRouter.delete('/:id', deleteInterviewExperience)
interviewExperiencesRouter.patch('/:id', validate(updateExperienceSchema), updateInterviewExperience)


module.exports = interviewExperiencesRouter

