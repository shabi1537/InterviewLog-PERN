const nodemailer = require("nodemailer");
const { env } = require("../config/env");
const { logger } = require("../config/logger");

// Create reusable transporter object
const transporter = nodemailer.createTransport({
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
