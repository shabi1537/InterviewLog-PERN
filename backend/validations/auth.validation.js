const Joi = require("joi");

//Signup validation schema
exports.signupSchema = Joi.object({

    full_name: Joi.string()
        .min(3)
        .max(50)
        .required()
        .messages({
            "string.empty": "Full name is required.",
            "string.min": "Full name must be at least 3 characters.",
            "string.max": "Full name cannot exceed 50 characters."
        }),

    email: Joi.string()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.email": "Please enter a valid email address",
            "string.empty": "Email is required"
        }),


    password: Joi.string()
        .min(6)
        .required()
        .messages({
            "string.empty": "Password is required.",
            "string.min": "Password must be at least 6 characters long."
        }),

    confirm_password: Joi.string()
        .valid(Joi.ref("password"))   // matches password
        .required()
        .messages({
            "any.only": "Passwords do not match.",
            "string.empty": "Confirm password is required."
        }),

    start_date: Joi.number()
        .integer()
        .required()
        .messages({
            "number.base": "Start year must be a valid year."
        }),

    end_date: Joi.number()
        .integer()
        .min(Joi.ref("start_date", { adjust: v => v + 2 }))
        .required()
        .messages({
            "number.min": "End year must be at least 2 years after start year."
        }),

    branch: Joi.string()
        .required()
        .messages({
            "string.empty": "Branch is required."
        }),

    stream: Joi.string()
        .required(),

    college_name: Joi.string()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.empty": "College name is required.",
            "string.min": "College name must be at least 2 characters."
        }),

    avatar_type: Joi.string()
        .valid("PRESET")  
        .optional(),      

    avatar_key: Joi.string()
        .optional(),

});


//Login validation schema
exports.resendEmailSchema = Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required(),
});

exports.loginSchema = Joi.object({
    email: Joi.string()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.email": "Please enter a valid email address",
            "string.empty": "Email is required"
        }),

    password: Joi.string().required(),
});


