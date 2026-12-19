const { Sequelize } = require("sequelize");
const { env } = require("./env.js");
const { logger } = require("./logger.js")

// Create Sequelize instance
const sequelize = new Sequelize(
    env.DB_NAME,
    env.DB_USER,
    env.DB_PASS,
    {
        host: env.DB_HOST,
        port: env.DB_PORT,
        dialect: "postgres",
        logging: (msg) => logger.debug(msg),
        pool: {
            max: 10,
            min: 0,
            acquire: 30000,
            idle: 10000,
        },
    }
);

// Test database connection
const connectDB = async () => {
    try {
        await sequelize.authenticate();
        logger.info("Database connected successfully using Sequelize!");
    } 
    catch (error) {
        logger.error("Unable to connect to database:", error);
        process.exit(1);
    }
};

module.exports = {sequelize, connectDB}
