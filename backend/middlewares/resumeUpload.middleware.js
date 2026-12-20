const multer = require('multer');
const { MAX_RESUME_BYTES } = require('../utils/resumeStorage');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 8, parts: 9, fieldSize: 20 * 1024 },
    fileFilter(_req, file, callback) {
        if (file.fieldname !== 'resume' || !/\.pdf$/i.test(file.originalname) || file.mimetype !== 'application/pdf') {
            const error = new Error('Only one PDF resume is allowed');
            error.statusCode = 400;
            error.errorCode = 'INVALID_RESUME';
            return callback(error);
        }
        callback(null, true);
    },
}).single('resume');

exports.optionalResumeUpload = (req, res, next) => {
    upload(req, res, (error) => {
        if (!error) return next();
        if (error instanceof multer.MulterError) {
            error.statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
            error.errorCode = 'INVALID_RESUME';
            error.message = error.code === 'LIMIT_FILE_SIZE' ? 'Resume exceeds 5 MB' : 'Invalid resume upload';
        }
        next(error);
    });
};
