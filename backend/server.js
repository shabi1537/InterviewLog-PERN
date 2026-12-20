const app = require('./app.js')
const { createServer } = require('node:http')
const { attachChatSocket } = require('./socket/chat.socket.js')
const { allowedOrigins } = require('./config/origins.js')
const { connectDB, sequelize } = require('./config/db.js')
const {env} = require('./config/env.js')
const {logger} = require('./config/logger.js')
const { verifyEmailTransport } = require('./utils/email.util.js')

const startServer = async () => {
    try {
        logger.info("Starting server...");

        // Step 1: Check DB connection
        await connectDB();

        if (env.ISOLATED_RUNTIME_CONFIRM) {
            if (env.ISOLATED_RUNTIME_CONFIRM !== 'I_AUTHORIZE_ISOLATED_RUNTIME' ||
                env.DB_HOST !== '127.0.0.1' ||
                env.DB_NAME !== env.ISOLATED_RUNTIME_DB_NAME) {
                throw new Error('Isolated runtime target configuration is invalid');
            }
            const { verifyConnectedTarget } = require('./migrations/runner.js');
            await verifyConnectedTarget(sequelize, {
                name: env.ISOLATED_RUNTIME_DB_NAME,
                user: env.DB_USER,
                host: env.DB_HOST,
                port: Number(env.DB_PORT),
            });
        }

        // Preserve the production SMTP diagnostic without import-time network access.
        verifyEmailTransport();

        // Step 2: Start listening after database authentication
        const onListening = () => {
            logger.info(`Server running on port ${env.PORT}`);
        };
        const httpServer = createServer(app);
        attachChatSocket(httpServer, allowedOrigins);
        if (env.ISOLATED_RUNTIME_CONFIRM) httpServer.listen(env.PORT, '127.0.0.1', onListening);
        else httpServer.listen(env.PORT, onListening);

    } catch (error) {
        logger.error("Failed to start server");
        process.exit(1);
    }
};

// Call the function
startServer();


