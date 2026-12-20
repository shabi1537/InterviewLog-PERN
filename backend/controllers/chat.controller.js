const { successResponse } = require('../utils/response.utils');
const chat = require('../services/chat.service');
const { publishMessage } = require('../socket/chat.socket');

exports.createConversation = async (req, res, next) => {
    try {
        const conversation = await chat.getOrCreateConversationService(req.user.id, req.body.targetUserId);
        const data = await chat.getConversationService(req.user.id, conversation.id);
        return successResponse(res, 200, 'Conversation ready', data);
    } catch (error) { next(error); }
};

exports.listConversations = async (req, res, next) => {
    try {
        const data = await chat.getUserConversationsService(req.user.id);
        return successResponse(res, 200, 'Conversations fetched', data);
    } catch (error) { next(error); }
};

exports.getConversation = async (req, res, next) => {
    try {
        const data = await chat.getConversationService(req.user.id, req.params.id);
        return successResponse(res, 200, 'Conversation fetched', data);
    } catch (error) { next(error); }
};

exports.getMessages = async (req, res, next) => {
    try {
        const page = req.query.page === undefined ? 1 : Number(req.query.page);
        const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
        const data = await chat.getMessagesService(req.user.id, req.params.id, { page, limit });
        return successResponse(res, 200, 'Messages fetched', data);
    } catch (error) { next(error); }
};

exports.sendMessage = async (req, res, next) => {
    try {
        const result = await chat.sendMessageWithResultService(req.user.id, req.params.id,
            req.body.content, req.body.clientMessageId);
        if (result.created) await publishMessage(req.user.id, req.params.id, result.message);
        return successResponse(res, result.created ? 201 : 200, 'Message saved', result.message);
    } catch (error) { next(error); }
};
