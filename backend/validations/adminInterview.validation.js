const Joi = require('joi');

exports.rejectExperienceSchema = Joi.object({
    reason: Joi.string().valid('Spam', 'Fake', 'Abusive').required(),
});
