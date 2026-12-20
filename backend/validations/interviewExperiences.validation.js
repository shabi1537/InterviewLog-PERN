const Joi = require("joi");

exports.createExperienceSchema = Joi.object({

    title: Joi.string().min(5).max(100).required(),

    company_name: Joi.string().min(2).max(100).required(),

    role: Joi.string().min(2).max(100).required(),

    difficulty: Joi.string()
        .valid("easy", "medium", "hard")
        .optional(),

    job_type: Joi.string()
        .valid('oncampus(internship)', 'oncampus(internship + fulltime)', 'offcampus(internship)', 'offcampus(internship + fulltime)')
        .required(),

    interview_date: Joi.date().required(),

    description: Joi.string().min(10).required(),
});




exports.updateExperienceSchema = Joi.object({

    title: Joi.string().min(5).max(100).optional(),

    company_name: Joi.string().min(2).optional(),

    role: Joi.string().min(2).optional(),

    difficulty: Joi.string()
        .valid("easy", "medium", "hard")
        .optional(),

    job_type: Joi.string()
        .valid(
            "oncampus(internship)",
            "oncampus(internship + fulltime)",
            "offcampus(internship)",
            "offcampus(internship + fulltime)"
        )
        .optional(),

    interview_date: Joi.date().optional(),

    description: Joi.string().min(10).optional(),
    remove_resume: Joi.boolean().optional(),
}); // The service also accepts a file-only multipart update.

