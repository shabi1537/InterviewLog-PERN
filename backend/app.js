const express = require('express')
const app = express()

const cookieParser = require('cookie-parser')
const cors = require('cors')
const { allowedOrigins } = require('./config/origins.js')

const { errorHandler } = require('./middlewares/error.middleware.js')

const authRouter = require('./routes/auth.routes.js')
const interviewExperiencesRouter = require('./routes/interviewExperiences.routes.js')
const adminRouter = require('./routes/admin.routes.js')
const userRouter = require('./routes/user.routes.js')
const passwordResetRouter = require('./routes/passwordReset.routes')
const collegeUsersRouter = require('./routes/collegeUsers.routes.js')
const collegeRouter = require('./routes/college.routes.js')
const friendsRouter = require('./routes/friendship.routes.js')
const chatRouter = require('./routes/chat.routes.js')

app.use(express.json());
app.use(express.urlencoded({ extended: true }))
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));
app.use(cookieParser());

app.use('/api/auth', authRouter)
app.use('/api/interview-experiences', interviewExperiencesRouter)
app.use('/api/user', userRouter)
app.use('/api/password-reset', passwordResetRouter)
app.use('/api/college-people', collegeUsersRouter)
app.use('/api/colleges', collegeRouter)
app.use('/api/friends', friendsRouter)
app.use('/api/chat', chatRouter)
app.use('/api/admin', adminRouter)

app.use(errorHandler);

module.exports = app;
