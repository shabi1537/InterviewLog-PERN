const express = require('express');
const { authMiddleware } = require('../middlewares/auth.middleware');
const controller = require('../controllers/chat.controller');

const router = express.Router();
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validateId = (value, next) => {
    if (typeof value === 'string' && uuid.test(value)) return next();
    const error = new Error('Invalid id');
    error.statusCode = 400;
    return next(error);
};
const targetId = (req, res, next) => validateId(req.body?.targetUserId, next);
const conversationId = (req, res, next) => validateId(req.params.id, next);

router.use(authMiddleware);
router.get('/conversations', controller.listConversations);
router.post('/conversations', targetId, controller.createConversation);
router.get('/conversations/:id', conversationId, controller.getConversation);
router.get('/conversations/:id/messages', conversationId, controller.getMessages);
router.post('/conversations/:id/messages', conversationId, controller.sendMessage);

module.exports = router;
