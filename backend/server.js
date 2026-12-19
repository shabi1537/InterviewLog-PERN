const app = require('./app.js')
const { connectDB } = require('./config/db.js')
const {env} = require('./config/env.js')
const {logger} = require('./config/logger.js')
const { verifyEmailTransport } = require('./utils/email.util.js')

const startServer = async () => {
    try {
        logger.info("Starting server...");

        // Step 1: Check DB connection
        await connectDB();

        // Preserve the production SMTP diagnostic without import-time network access.
        verifyEmailTransport();

        // Step 2: Start listening after database authentication
        app.listen(env.PORT, () => {
            logger.info(`Server running on port ${env.PORT}`);
        });

    } catch (error) {
        logger.error("Failed to start server");
        process.exit(1);
    }
};

// Call the function
startServer();


