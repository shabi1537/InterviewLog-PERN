const { Op, UniqueConstraintError } = require('sequelize');
const { Conversation, Message, User, sequelize } = require('../models');
const { normalizeUserPair } = require('../utils/friendship.util');
const { hasAcceptedFriendshipService } = require('./friendship.service');

const MAX_MESSAGE_LENGTH = 2000;
const MAX_PAGE_SIZE = 50;

function fail(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    throw error;
}

function pairColumns(userId, targetUserId) {
    if (userId === targetUserId) fail('You cannot chat with yourself', 400);
    const { user_one, user_two } = normalizeUserPair(userId, targetUserId);
    return { user_one_id: user_one, user_two_id: user_two };
}

async function requireEligibility(userId, otherId, options = {}) {
    if (!await hasAcceptedFriendshipService(userId, otherId, options)) {
        fail('Chat requires an active accepted friendship', 403);
    }
}

async function authorizedConversation(userId, conversationId, options = {}) {
    const conversation = await Conversation.findByPk(conversationId, options);
    if (!conversation || conversation.is_deleted ||
        (conversation.user_one_id !== userId && conversation.user_two_id !== userId)) {
        fail('Conversation not found', 404);
    }
    const otherId = conversation.user_one_id === userId ? conversation.user_two_id : conversation.user_one_id;
    await requireEligibility(userId, otherId, options);
    return { conversation, otherId };
}

async function viewConversation(conversation, userId) {
    const otherId = conversation.user_one_id === userId ? conversation.user_two_id : conversation.user_one_id;
    const other = await User.findByPk(otherId, {
        attributes: ['id', 'full_name', 'avatar_key'],
    });
    return {
        id: conversation.id,
        other_user: other,
        last_message_text: conversation.last_message_text,
        last_message_at: conversation.last_message_at,
        unread_count: conversation.user_one_id === userId ? conversation.user_one_unread : conversation.user_two_unread,
        created_at: conversation.createdAt,
    };
}

exports.getOrCreateConversationService = async (userId, targetUserId) => {
    const pair = pairColumns(userId, targetUserId);
    try {
        return await sequelize.transaction(async (transaction) => {
            await requireEligibility(userId, targetUserId, { transaction, lock: transaction.LOCK.UPDATE });
            const existing = await Conversation.findOne({ where: pair, transaction });
            if (existing) {
                if (existing.is_deleted) await existing.update({ is_deleted: false }, { transaction });
                return existing;
            }
            return Conversation.create(pair, { transaction });
        });
    } catch (error) {
        if (!(error instanceof UniqueConstraintError)) throw error;
        await requireEligibility(userId, targetUserId);
        const conversation = await Conversation.findOne({ where: pair });
        if (conversation) {
            if (conversation.is_deleted) await conversation.update({ is_deleted: false });
            return conversation;
        }
        throw error;
    }
};

exports.getConversationService = async (userId, conversationId) => {
    const { conversation } = await authorizedConversation(userId, conversationId);
    return viewConversation(conversation, userId);
};

exports.getUserConversationsService = async (userId) => {
    const conversations = await Conversation.findAll({
        where: { is_deleted: false, [Op.or]: [{ user_one_id: userId }, { user_two_id: userId }] },
        order: [['last_message_at', 'DESC NULLS LAST'], ['createdAt', 'DESC'], ['id', 'DESC']],
    });
    const eligible = [];
    for (const conversation of conversations) {
        const otherId = conversation.user_one_id === userId ? conversation.user_two_id : conversation.user_one_id;
        if (await hasAcceptedFriendshipService(userId, otherId)) {
            eligible.push(await viewConversation(conversation, userId));
        }
    }
    return eligible;
};

exports.getMessagesService = async (userId, conversationId, { page = 1, limit = 20 } = {}) => {
    await authorizedConversation(userId, conversationId);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
        fail('Invalid pagination', 400);
    }
    const offset = (page - 1) * limit;
    const { rows, count } = await Message.findAndCountAll({
        where: { conversation_id: conversationId, is_deleted: false },
        attributes: ['id', 'conversation_id', 'sender_id', 'content', 'status', 'createdAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit, offset,
    });
    return { messages: rows.reverse(), pagination: { page, limit, total: count, hasMore: offset + rows.length < count } };
};

exports.sendMessageService = async (senderId, conversationId, content) => {
    if (typeof content !== 'string' || !content.trim()) fail('Message cannot be empty', 400);
    const cleanContent = content.trim();
    if (cleanContent.length > MAX_MESSAGE_LENGTH) fail('Message is too long', 400);
    return sequelize.transaction(async (transaction) => {
        const { conversation, otherId } = await authorizedConversation(senderId, conversationId, {
            transaction, lock: transaction.LOCK.UPDATE,
        });
        const message = await Message.create({
            conversation_id: conversation.id, sender_id: senderId,
            content: cleanContent, status: 'SENT',
        }, { transaction });
        await conversation.update({
            last_message_text: cleanContent, last_message_at: message.createdAt,
        }, { transaction });
        const unreadField = conversation.user_one_id === otherId ? 'user_one_unread' : 'user_two_unread';
        await Conversation.increment({ [unreadField]: 1 }, { where: { id: conversation.id }, transaction });
        return message;
    });
};

exports.markDeliveredService = async (recipientId, messageId) => {
    const message = await Message.findByPk(messageId);
    if (!message) fail('Message not found', 404);
    const { otherId } = await authorizedConversation(recipientId, message.conversation_id);
    if (message.sender_id !== otherId) fail('Only the recipient can acknowledge delivery', 403);
    const [changed] = await Message.update({ status: 'DELIVERED' }, {
        where: { id: messageId, sender_id: otherId, status: 'SENT', is_deleted: false },
    });
    return changed > 0;
};

exports.markSeenService = async (recipientId, conversationId) => sequelize.transaction(async (transaction) => {
    const { conversation, otherId } = await authorizedConversation(recipientId, conversationId, {
        transaction, lock: transaction.LOCK.UPDATE,
    });
    await Message.update({ status: 'SEEN' }, {
        where: { conversation_id: conversation.id, sender_id: otherId,
            status: { [Op.in]: ['SENT', 'DELIVERED'] }, is_deleted: false },
        transaction,
    });
    const unreadField = conversation.user_one_id === recipientId ? 'user_one_unread' : 'user_two_unread';
    await Conversation.update({ [unreadField]: 0 }, { where: { id: conversation.id }, transaction });
    return true;
});

exports.authorizedConversation = authorizedConversation;
exports.MAX_MESSAGE_LENGTH = MAX_MESSAGE_LENGTH;
