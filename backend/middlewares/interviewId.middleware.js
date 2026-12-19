exports.validateInterviewId = (req, res, next, id) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        const error = new Error('Invalid interview ID');
        error.statusCode = 400;
        error.errorCode = 'INVALID_INTERVIEW_ID';
        return next(error);
    }
    next();
};
