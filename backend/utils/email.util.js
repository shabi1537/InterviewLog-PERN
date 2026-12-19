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

// Verify transporter configuration (runs once on app start)
transporter.verify((error, success) => {
  if (error) {
    logger.error("Email transporter verification failed", error);
  } else {
    logger.info("Email transporter is ready");
  }
});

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

    logger.info(`Email sent to ${to} | Message ID: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error("Failed to send email", error);
    throw new Error("Email delivery failed");
  }
};
