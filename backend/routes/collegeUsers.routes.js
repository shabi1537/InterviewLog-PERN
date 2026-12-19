const express = require('express')
const collegeUsersRouter = express.Router()


//controllers
const { getMyCollegeUsers,
        getSingleMyCollegeUser,
 } = require('../controllers/collegeUsers.controller')

//middlewares
const { authMiddleware } = require('../middlewares/auth.middleware')


//routes

collegeUsersRouter.use(authMiddleware)

collegeUsersRouter.get('/', getMyCollegeUsers)
collegeUsersRouter.get('/:id', getSingleMyCollegeUser)

module.exports = collegeUsersRouter