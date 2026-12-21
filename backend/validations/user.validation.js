const Joi = require('joi')

const editableAvatars = ['default', ...Array.from({ length: 7 }, (_, index) => `avatar_${index + 1}.png`)];

// Update profile validation schema
exports.updateUserSchema = Joi.object({

    full_name: Joi.string()
        .min(3)
        .max(50)
        .optional()
        .empty("")
        .messages({
            "string.min": "Full name must be at least 3 characters.",
            "string.max": "Full name cannot exceed 50 characters."
        }),

    start_date: Joi.number()
        .integer()
        .optional()
        .empty("")
        .messages({
            "number.base": "Start year must be a valid year."
        }),

    end_date: Joi.number()
        .integer()
        .optional()
        .empty("")
        .messages({ "number.base": "End year must be a valid year." }),

    branch: Joi.string()
        .optional()
        .empty("")
        .messages({
            "string.empty": "Branch cannot be empty."
        }),

    stream: Joi.string()
        .optional()
        .empty(""),

    avatar_key: Joi.string()
        .valid(...editableAvatars)
        .optional()
        .empty(""),

})
    .min(1)
    .options({ allowUnknown: false });



exports.changePasswordSchema = Joi.object({

    oldPassword: Joi.string()
        .min(6)
        .required()
        .messages({
            "string.empty": "Old Password is requires",
            "string.min": "Password must be at least 6 characters long.",
            "any.required": "Old password is required"
        }),

    newPassword: Joi.string()
        .min(6)
        .required()
        .disallow(Joi.ref('oldPassword'))
        .messages({
            "string.empty": "New Password is requires",
            "string.min": "Password must be at least 6 characters long.",
            "any.invalid": "New password must be different from old password",
            "any.required": "New password is required",
        })

})

exports.deactivateAccountSchema = Joi.object({
    password: Joi.string().required()
})


exports.deleteAccountSchema = Joi.object({
    password: Joi.string().required()
})


