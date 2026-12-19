const { sequelize } = require('./db.js');
const { logger } = require('./logger.js');
const { env } = require('./env.js');

exports.syncDB = async () => {
    try {
        logger.info("⏳ Syncing database...");

        if (env.NODE_ENV === "development") {
            await sequelize.sync({ alter: true });
            logger.info("🔧 Development sync (alter: true) completed.");
        } else {
            await sequelize.sync();
            logger.info("📦 Production sync completed.");
        }

        logger.info("✅ Database synchronized successfully!");

    } catch (error) {
        logger.error("❌ Database sync failed:", error);
        process.exit(1);
    }
};
