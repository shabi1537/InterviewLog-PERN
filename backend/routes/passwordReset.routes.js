const express = require("express");
const router = express.Router();

// Controller
const {
    requestPasswordReset,
    verifyPasswordResetToken,
    resetPassword,
} = require("../controllers/passwordReset.controller");

// Validators (optional, can use Joi or your validate middleware)
const { validate } = require("../middlewares/validate.middleware");
const { passwordResetRequestSchema, passwordResetSchema } = require("../validations/passwordReset.validation");

// 1- Request password reset (user submits email)
router.post("/request", validate(passwordResetRequestSchema), requestPasswordReset)

// 2- Verify token (optional)
router.get("/verify/:token", verifyPasswordResetToken);

// 3- Reset password (user submits token + new password)
router.post("/reset/:token", validate(passwordResetSchema), resetPassword);

module.exports = router;    
