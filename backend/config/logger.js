const winston = require('winston');

// Custom log format for development (pretty logs)
const devFormat = winston.format.printf(({ level, message, timestamp }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${message}`;
});

// Logger object used everywhere
exports.logger = winston.createLogger({
    // Only show debug in development
    level: process.env.NODE_ENV === "production" ? "info" : "debug",

    // Default log format (for files)
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),

    transports: [
        // Console output
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp(),
                devFormat
            ),
        }),

        // Save errors to error.log
        new winston.transports.File({
            filename: "logs/error.log",
            level: "error",
        }),

        // Save all logs to combined.log
        new winston.transports.File({
            filename: "logs/combined.log",
        }),
    ],
});
