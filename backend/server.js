const express = require('express')
const app = express()

const cookieParser = require('cookie-parser') 
const cors = require('cors')

const { connectDB } = require('./config/db.js')
const {env} = require('./config/env.js')
const {syncDB} = require('./config/sync.js')
const {logger} = require('./config/logger.js')

//middlewares
const {errorHandler} = require('./middlewares/error.middleware.js')

//routes
const authRouter = require('./routes/auth.routes.js')
const interviewExperiencesRouter = require('./routes/interviewExperiences.routes.js')
const adminRouter = require('./routes/admin.routes.js')
const userRouter = require('./routes/user.routes.js')
const passwordResetRouter = require('./routes/passwordReset.routes');
const collegeUsersRouter = require('./routes/collegeUsers.routes.js')
const friendsRouter = require('./routes/friendship.routes.js')



// Parse JSON body
app.use(express.json());
app.use(express.urlencoded({extended: true}))
app.use(cors({
    origin:['http://localhost:5173', 'http://localhost:5174'], // or your frontend URL
    credentials: true
}));

app.use(cookieParser());



app.use('/api/auth', authRouter)
app.use('/api/interview-experiences', interviewExperiencesRouter)
app.use('/api/user', userRouter)
app.use('/api/password-reset', passwordResetRouter);

//college-users
app.use('/api/college-people', collegeUsersRouter)

//friends
app.use('/api/friends', friendsRouter)

 
// Admin routes
app.use('/api/admin', adminRouter)

// Global Error Handler (MUST be last)
app.use(errorHandler);

const startServer = async () => {
    try {
        logger.info("Starting server...");

        // Step 1: Check DB connection
        await connectDB();

        // Step 2: Sync all models
        await syncDB();

        // Step 3: Start listening
        app.listen(env.PORT, () => {
            logger.info(`Server running on port ${env.PORT}`);
        });

    } catch (error) {
        logger.error("Failed to start server:", error);
        process.exit(1);
    }
};

// Call the function
startServer();


