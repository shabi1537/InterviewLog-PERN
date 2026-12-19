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
const { recoveryRateLimit } = require("../middlewares/recoveryRateLimit.middleware");
const { forgotPasswordSchema, resetPasswordSchema } = require("../validations/passwordReset.validation");

// 1- Request password reset (user submits email)
router.post("/request", recoveryRateLimit, validate(forgotPasswordSchema), requestPasswordReset)

// 2- Verify token (optional)
router.get("/verify/:token", verifyPasswordResetToken);

// 3- Reset password (user submits token + new password)
router.post("/reset/:token", validate(resetPasswordSchema), resetPassword);

module.exports = router;    
