const { Op, UniqueConstraintError } = require('sequelize')
const db = require('../models')
const { normalizeUserPair } = require('../utils/friendship.util');
const { User, Friendship } = db



exports.sendFriendRequestService = async (senderId, receiverId) => {

    // 1- Prevent self-request
    if (senderId === receiverId) {
        const err = new Error("You cannot send a friend request to yourself");
        err.statusCode = 400;
        throw err;
    }

    // 2- Ensure receiver exists
    const receiver = await User.findOne({
        where: {
            id: receiverId,
            is_active: true,
        }
    });

    if (!receiver) {
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }

    // 3- Normalize pair (prevents duplicates & race issues)
    const { user_one, user_two } = normalizeUserPair(senderId, receiverId);

    // 4- Check existing friendship
    const existingFriendship = await Friendship.findOne({
        where: { user_one, user_two },
    });

    if (existingFriendship) {

        // 4a. Already pending
        if (existingFriendship.status === "PENDING") {
            const err = new Error("Friend request already sent");
            err.statusCode = 400;
            throw err;
        }

        // 4b. Already friends
        if (existingFriendship.status === "ACCEPTED") {
            const err = new Error("You are already friends");
            err.statusCode = 400;
            throw err;
        }

        // 4c. Blocked (either side)
        if (existingFriendship.status === "BLOCKED") {
            const err = new Error("You cannot send a friend request to this user");
            err.statusCode = 403;
            throw err;
        }
    }

    // 5- Create new friend request
    try {
        await Friendship.create({
            user_one, user_two, sender_id: senderId, receiver_id: receiverId, status: 'PENDING',
        });
    } catch (error) {
        if (!(error instanceof UniqueConstraintError)) throw error;
        const conflict = new Error('Friendship already exists');
        conflict.statusCode = 409;
        throw conflict;
    }

    return true;
};





exports.cancelSentFriendRequestService = async (userId, friendshipId) => {

    // 1- Find friendship request
    const friendship = await Friendship.findByPk(friendshipId);

    if (!friendship) {
        const err = new Error("Friend request not found");
        err.statusCode = 404;
        throw err;
    }

    // 2- Must be pending
    if (friendship.status !== "PENDING") {
        const err = new Error("Friend request is no longer pending");
        err.statusCode = 400;
        throw err;
    }

    // 3- Only sender can cancel
    if (friendship.sender_id !== userId) {
        const err = new Error("You are not allowed to cancel this request");
        err.statusCode = 403;
        throw err;
    }

    // 4- Delete request
    const removed = await Friendship.destroy({ where: { id: friendshipId, sender_id: userId, status: 'PENDING' } });
    if (!removed) {
        const err = new Error('Friend request is no longer pending');
        err.statusCode = 409;
        throw err;
    }

    return true;
};




exports.acceptFriendRequestService = async (userId, friendshipId) => {

    // 1- Find friendship request
    const friendship = await Friendship.findByPk(friendshipId);

    if (!friendship) {
        const err = new Error("Friend request not found");
        err.statusCode = 404;
        throw err;
    }

    // 2- Must be pending
    if (friendship.status !== "PENDING") {
        const err = new Error("Friend request is no longer pending");
        err.statusCode = 400;
        throw err;
    }

    // 3- Only receiver can accept
    if (friendship.receiver_id !== userId) {
        const err = new Error("You are not allowed to accept this request");
        err.statusCode = 403;
        throw err;
    }

    // 4- Accept request
    const [changed] = await Friendship.update({ status: 'ACCEPTED' }, {
        where: { id: friendshipId, receiver_id: userId, status: 'PENDING' },
    });
    if (!changed) {
        const err = new Error('Friend request is no longer pending');
        err.statusCode = 409;
        throw err;
    }

    return true;
};



exports.rejectFriendRequestService = async (userId, friendshipId) => {

    // 1- Find friendship request
    const friendship = await Friendship.findByPk(friendshipId);

    if (!friendship) {
        const err = new Error("Friend request not found");
        err.statusCode = 404;
        throw err;
    }

    // 2- Must be pending
    if (friendship.status !== "PENDING") {
        const err = new Error("Friend request is no longer pending");
        err.statusCode = 400;
        throw err;
    }

    // 3- Only receiver can accept
    if (friendship.receiver_id !== userId) {
        const err = new Error("You are not allowed to reject this request");
        err.statusCode = 403;
        throw err;
    }

    // 4- Delete request
    const removed = await Friendship.destroy({ where: { id: friendshipId, receiver_id: userId, status: 'PENDING' } });
    if (!removed) {
        const err = new Error('Friend request is no longer pending');
        err.statusCode = 409;
        throw err;
    }

    return true;
}




exports.unfriendService = async (userId, targetUserId) => {

    // 1- Prevent self-unfriend
    if (userId === targetUserId) {
        const err = new Error("You cannot unfriend yourself");
        err.statusCode = 400;
        throw err;
    }

    // 2- Find accepted friendship
    const friendship = await Friendship.findOne({
        where: {
            status: "ACCEPTED",
            ...normalizeUserPair(userId, targetUserId),
        },
    });

    if (!friendship) {
        const err = new Error("You are not friends with this user");
        err.statusCode = 400;
        throw err;
    }

    // 3- Delete friendship
    const removed = await Friendship.destroy({ where: { id: friendship.id, status: 'ACCEPTED' } });
    if (!removed) {
        const err = new Error('Friendship is no longer accepted');
        err.statusCode = 409;
        throw err;
    }

    return true;
};


exports.getPendingFriendRequestsService = async (userId) => {

    const requests = await Friendship.findAll({
        where: {
            receiver_id: userId,
            status: "PENDING",
        },
        include: [
            {
                model: User,
                as: "sender",
                attributes: ["id", "full_name", "branch", "stream", "avatar_key"],
            },
        ],
        order: [["created_at", "DESC"]],
    });

    return requests;
};


exports.getSentFriendRequestsService = async (userId) => {

    const requests = await Friendship.findAll({
        where: {
            sender_id: userId,
            status: "PENDING",
        },
        include: [
            {
                model: User,
                as: "receiver",
                attributes: ["id", "full_name", "branch","stream", "avatar_key"],
            },
        ],
        order: [["created_at", "DESC"]],
    });

    return requests;
};


exports.getFriendsListService = async (userId) => {

    const friendship = await Friendship.findAll({
        where: {
            status: "ACCEPTED",
            [Op.or]: [
                { user_one: userId },
                { user_two: userId },
            ],
        },
        include: [
            {
                model: User,
                as: "userOne",
                attributes: ["id", "full_name", "email", "avatar_key"],
            },
            {
                model: User,
                as: "userTwo",
                attributes: ["id", "full_name", "email", "avatar_key"],
            },
        ],
    });

    if (friendship.length === 0) {
        return []
    }

    // Extract the other user
    const friends = friendship.map((friendship) => {
        if (friendship.userOne.id === userId) {
            return friendship.userTwo;
        }
        return friendship.userOne;
    });

    return friends;
};




exports.getFriendService = async (userId, friendId) => {

    const friendship = await Friendship.findOne({
        where: {
            status: "ACCEPTED",
            [Op.or]: [
                {
                    user_one: userId,
                    user_two: friendId,
                },
                {
                    user_one: friendId,
                    user_two: userId,
                },
            ],
        },
        include: [
            {
                model: User,
                as: "userOne",
                attributes: ["id", "full_name", "email", "avatar_key"],
            },
            {
                model: User,
                as: "userTwo",
                attributes: ["id", "full_name", "email", "avatar_key"],
            },
        ],
    });

    if (!friendship) {
        return null; // not friends
    }

    // Return only the friend (not the user himself)
    return friendship.userOne.id === userId
        ? friendship.userTwo
        : friendship.userOne;
};





exports.blockUserService = async (blockerId, targetUserId) => {

    // 1- Prevent self-block
    if (blockerId === targetUserId) {
        const err = new Error("You cannot block yourself");
        err.statusCode = 400;
        throw err;
    }

    // 2- Ensure target exists
    const targetUser = await User.findByPk(targetUserId);
    if (!targetUser) {
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }

    // 3- Normalize pair
    const { user_one, user_two } = normalizeUserPair(blockerId, targetUserId);

    // 4- Find existing relationship
    const existing = await Friendship.findOne({
        where: { user_one, user_two },
    });

    // 5- Already blocked by this user
    if (existing && existing.status === 'BLOCKED') {
        const err = new Error(existing.blocked_by === blockerId ? 'User is already blocked' : 'You cannot change this block');
        err.statusCode = existing.blocked_by === blockerId ? 400 : 403;
        throw err;
    }

    // 6- Update or create block
    if (existing) {
        const [changed] = await Friendship.update({ status: 'BLOCKED', blocked_by: blockerId }, {
            where: { id: existing.id, status: existing.status },
        });
        if (!changed) {
            const err = new Error('Friendship changed; retry the request');
            err.statusCode = 409;
            throw err;
        }
    } else {
        try {
        await Friendship.create({
            user_one,
            user_two,
            sender_id: blockerId,
            receiver_id: targetUserId,
            status: "BLOCKED",
            blocked_by: blockerId,
        });
        } catch (error) {
            if (!(error instanceof UniqueConstraintError)) throw error;
            const conflict = new Error('Friendship changed; retry the request');
            conflict.statusCode = 409;
            throw conflict;
        }
    }

    return true;
};





exports.unblockUserService = async (blockerId, targetUserId) => {

    // 1- Prevent self-unblock
    if (blockerId === targetUserId) {
        const err = new Error("You cannot unblock yourself");
        err.statusCode = 400;
        throw err;
    }

    // 2- Ensure target user exists
    const targetUser = await User.findByPk(targetUserId);
    if (!targetUser) {
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }

    // 3- Normalize pair
    const { user_one, user_two } = normalizeUserPair(blockerId, targetUserId);

    // 4- Find existing relationship
    const friendship = await Friendship.findOne({
        where: { user_one, user_two },
    });

    if (!friendship) {
        const err = new Error("User is not blocked");
        err.statusCode = 400;
        throw err;
    }

    // 5- Must be BLOCKED
    if (friendship.status !== "BLOCKED") {
        const err = new Error("User is not blocked");
        err.statusCode = 400;
        throw err;
    }

    // 6- Only blocker can unblock
    if (friendship.blocked_by !== blockerId) {
        const err = new Error("You are not allowed to unblock this user");
        err.statusCode = 403;
        throw err;
    }

    // 7- Remove block (reset relationship)
    const removed = await Friendship.destroy({ where: { id: friendship.id, status: 'BLOCKED', blocked_by: blockerId } });
    if (!removed) {
        const err = new Error('Block changed; retry the request');
        err.statusCode = 409;
        throw err;
    }

    return true;
};






exports.getBlockedUsersService = async (userId) => {

    // 1- Find all users blocked by this user
    const blockedRelations = await Friendship.findAll({
        where: {
            status: "BLOCKED",
            blocked_by: userId,
        },
    });


    // 2- No blocked users → return empty list
    if (blockedRelations.length === 0) {
        return [];
    }

    // 3- Extract blocked user IDs
    const blockedUserIds = blockedRelations.map((relation) => {
        return relation.user_one === userId
            ? relation.user_two
            : relation.user_one;
    });

    // 4- Fetch user details
    const users = await User.findAll({
        where: { id: blockedUserIds },
        attributes: [
            "id",
            "full_name",
            "email",
            "avatar_key",
            "branch",
            "stream",
        ],
    });

    return users;
};


exports.getFriendshipStatusService = async (userId, otherUserId) => {

    if (userId === otherUserId) {
        const err = new Error('You cannot see your own friendship status')
        err.errorCode = 'BAD_REQUEST'
        err.statusCode = 400
        throw err
    }

    //check if other user exist

    const targetUser = await User.findByPk(otherUserId)
    if (!targetUser || !targetUser.is_active) {
        const err = new Error('Target user does not exist')
        err.statusCode = 404
        throw err
    }

    const friendship = await Friendship.findOne({
        where: {
            ...normalizeUserPair(userId, otherUserId)
        }
    })

    if (!friendship) {
        return 'NO_RELATION'
    }

    return friendship.status
}

// Reusable eligibility check for future HTTP and socket chat authorization.
exports.hasAcceptedFriendshipService = async (userId, otherUserId, options = {}) => {
    if (!userId || !otherUserId || userId === otherUserId) return false;
    const { user_one, user_two } = normalizeUserPair(userId, otherUserId);
    const [friendship, activeUsers] = await Promise.all([
        Friendship.findOne({ where: { user_one, user_two, status: 'ACCEPTED' }, transaction: options.transaction, lock: options.lock }),
        User.count({ where: { id: [userId, otherUserId], is_active: true }, transaction: options.transaction }),
    ]);
    return Boolean(friendship) && activeUsers === 2;
};
