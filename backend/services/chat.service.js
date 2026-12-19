const db = require("../models");
const { Conversation, Friendship, Message } = db;
const { normalizeUserPair } = require("../utils/friendship.util");
const { Sequelize, Op } = require('sequelize');



exports.getOrCreateConversationService = async (userId, targetUserId) => {

    if (userId === targetUserId) {
        const err = new Error("You cannot chat with yourself");
        err.statusCode = 400;
        throw err;
    }

    const { user_one, user_two } = normalizeUserPair(userId, targetUserId);

    // 1- Ensure they are friends & not blocked
    const relation = await Friendship.findOne({
        where: { user_one, user_two }
    });

    if (!relation || relation.status !== "ACCEPTED") {
        const err = new Error("You can only chat with friends");
        err.statusCode = 403;
        throw err;
    }

    if (relation.status === "BLOCKED") {
        const err = new Error("Chat not allowed. User is blocked");
        err.statusCode = 403;
        throw err;
    }

    // 2- Try to find an existing conversation
    let conversation = await Conversation.findOne({
        where: {
            user_one_id: user_one,
            user_two_id: user_two
        }
    });

    if (conversation) return conversation;

    // 3- Prevent duplicate conversations under race conditions
    try {
        conversation = await Conversation.create({
            user_one_id: user_one,
            user_two_id: user_two
        });

        return conversation;

    } catch (err) {

        // Unique constraint hit → someone else created it simultaneously
        if (err instanceof Sequelize.UniqueConstraintError) {
            conversation = await Conversation.findOne({
                where: {
                    user_one_id: user_one,
                    user_two_id: user_two
                }
            });

            if (conversation) return conversation;
        }

        throw err;
    }
};





exports.sendMessageService = async (senderId, receiverId, content) => {

    // 1- Validate content
    if (!content || content.trim() === "") {
        const err = new Error("Message cannot be empty");
        err.statusCode = 400;
        throw err;
    }

    // 2- Self-message prevention
    if (senderId === receiverId) {
        const err = new Error("You cannot message yourself");
        err.statusCode = 400;
        throw err;
    }

    //Normalize for relationship lookup
    const { user_one, user_two } = normalizeUserPair(senderId, receiverId);

    // 3- Friendship & block validation
    const relation = await Friendship.findOne({
        where: { user_one, user_two }
    });

    if (!relation || relation.status !== "ACCEPTED") {
        const err = new Error("You can only message friends");
        err.statusCode = 403;
        throw err;
    }

    if (relation.status === "BLOCKED") {
        const err = new Error("Messaging blocked");
        err.statusCode = 403;
        throw err;
    }

    // 4- Get or create conversation safely
    const conversation = await getOrCreateConversationService(senderId, receiverId);

    // 5- Store message
    const message = await Message.create({
        conversation_id: conversation.id,
        sender_id: senderId,
        content
    });

    return message;
};





exports.getMessagesService = async (userId, targetUserId, { page = 1, limit = 20 }) => {

    // 1- Self check
    if (userId === targetUserId) {
        const err = new Error("You cannot view messages with yourself");
        err.statusCode = 400;
        throw err;
    }

    // 2- Ensure valid friendship
    const { user_one, user_two } = normalizeUserPair(userId, targetUserId);

    const relation = await Friendship.findOne({
        where: { user_one, user_two }
    });

    if (!relation || relation.status !== "ACCEPTED") {
        const err = new Error("You can only view chat of your friends");
        err.statusCode = 403;
        throw err;
    }

    if (relation.status === "BLOCKED") {
        const err = new Error("Chat access blocked");
        err.statusCode = 403;
        throw err;
    }

    // 3- Ensure conversation exists
    const conversation = await getOrCreateConversationService(
        userId,
        targetUserId
    );

    // 4- Pagination Logic
    const offset = (page - 1) * limit;

    // 5- Fetch messages
    const { rows: messages, count: total } = await Message.findAndCountAll({
        where: {
            conversation_id: conversation.id
        },
        order: [["created_at", "DESC"]],  // newest first for pagination efficiency
        limit,
        offset
    });

    return {
        messages: messages.reverse(), // return chronologically
        pagination: {
            page,
            limit,
            total,
            hasMore: offset + messages.length < total
        }
    };
};



exports.getUserConversationsService = async (userId) => {
  const conversations = await Conversation.findAll({
    where: {
      [Op.or]: [
        { user_one_id: userId },
        { user_two_id: userId }
      ],
      is_deleted: false
    },

    include: [
      {
        model: User,
        as: "userOne",
        attributes: ["id", "name", "username", "profile_image"]
      },
      {
        model: User,
        as: "userTwo",
        attributes: ["id", "name", "username", "profile_image"]
      }
    ],

    order: [["last_message_at", "DESC"]],
  });

  // Transform result → UI Friendly format
  return conversations.map(conv => {
    const isUserOne = conv.user_one_id === userId;

    const otherUser = isUserOne ? conv.userTwo : conv.userOne;
    const unread = isUserOne
      ? conv.user_one_unread
      : conv.user_two_unread;

    return {
      conversation_id: conv.id,

      other_user: {
        id: otherUser?.id,
        name: otherUser?.name,
        username: otherUser?.username,
        profile_image: otherUser?.profile_image
      },

      last_message: conv.last_message_text,
      last_message_at: conv.last_message_at,

      unread_count: unread,

      created_at: conv.createdAt,
      updated_at: conv.updatedAt
    };
  });
};

module.exports = getUserConversationsService;
