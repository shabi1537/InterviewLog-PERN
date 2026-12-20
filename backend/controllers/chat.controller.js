const { successResponse } = require('../utils/response.utils');
const chat = require('../services/chat.service');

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
        const data = await chat.sendMessageService(req.user.id, req.params.id, req.body.content);
        return successResponse(res, 201, 'Message saved', data);
    } catch (error) { next(error); }
};
