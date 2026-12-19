const nodemailer = require("nodemailer");
const { env } = require("../config/env");
const { logger } = require("../config/logger");
const isolatedMail = env.ISOLATED_RUNTIME_CONFIRM === 'I_AUTHORIZE_ISOLATED_RUNTIME' &&
  env.DB_HOST === '127.0.0.1' && env.DB_NAME === env.ISOLATED_RUNTIME_DB_NAME;

// Create reusable transporter object
const transporter = isolatedMail ? null : nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  secure: env.SMTP_SECURE === "true", // true only for 465
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

// Called explicitly by the production server, never during app imports.
exports.verifyEmailTransport = () => {
  if (isolatedMail) {
    logger.info("Isolated runtime mail delivery disabled");
    return;
  }
  transporter.verify((error) => {
    if (error) {
      logger.error("Email transporter verification failed");
    } else {
      logger.info("Email transporter is ready");
    }
  });
};

/**
 * Send email utility
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 */

exports.sendEmail = async ({ to, subject, html }) => {
  if (isolatedMail) return { messageId: 'isolated-no-delivery' };
  try {
    const info = await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html,
    });

    logger.info("Email sent");
    return info;
  } catch (error) {
    logger.error("Failed to send email");
    throw new Error("Email delivery failed");
  }
};
