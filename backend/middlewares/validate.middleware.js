exports.validate = (schema) => {
    
    return (req, res, next) => {

        const { error } = schema.validate(req.body, { abortEarly: false });

        if (error) {
            
            const errors = error.details.map((err) => err.message);

            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: errors,
            });
        }

        next(); // go to controller
    };
};































