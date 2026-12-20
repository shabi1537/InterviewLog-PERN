const { successResponse } = require("../utils/response.utils");
const publishRelationshipChange = (...ids) => require('../socket/chat.socket').publishRelationshipChange(...ids);

const {
    sendFriendRequestService,
    acceptFriendRequestService,
    rejectFriendRequestService,
    cancelSentFriendRequestService,
    getPendingFriendRequestsService,
    getSentFriendRequestsService,
    getFriendsListService,
    getFriendService,
    blockUserService,
    unblockUserService,
    getBlockedUsersService,
    unfriendService,
    getFriendshipStatusService,
} = require("../services/friendship.service");



exports.sendFriendRequest = async (req, res, next) => {
    try {
        const senderId = req.user.id;
        const { receiverId } = req.body;

        await sendFriendRequestService(senderId, receiverId);

        return successResponse(res, 201, "Friend request sent");
    } catch (error) {
        next(error);
    }
};


exports.acceptFriendRequest = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id } = req.params; // friendshipId

        await acceptFriendRequestService(userId, id);

        return successResponse(res, 200, "Friend request accepted");
    } catch (error) {
        next(error);
    }
};


exports.rejectFriendRequest = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        await rejectFriendRequestService(userId, id);

        return successResponse(res, 200, "Friend request rejected");
    } catch (error) {
        next(error);
    }
};



exports.cancelSentFriendRequest = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        await cancelSentFriendRequestService(userId, id);

        return successResponse(res, 200, "Friend request cancelled");
    } catch (error) {
        next(error);
    }
};


exports.unfriend = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { targetUserId } = req.body;

        await unfriendService(userId, targetUserId);
        await publishRelationshipChange(userId, targetUserId);

        return successResponse(res, 200, "User unfriended successfully");
    } catch (error) {
        next(error);
    }
};


exports.getPendingFriendRequests = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const requests = await getPendingFriendRequestsService(userId);

        return successResponse(res, 200, "Pending friend requests", requests);
    } catch (error) {
        next(error);
    }
};



exports.getSentFriendRequests = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const requests = await getSentFriendRequestsService(userId);

        return successResponse(res, 200, "Sent friend requests", requests);
    } catch (error) {
        next(error);
    }
};



exports.getFriendsList = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const friends = await getFriendsListService(userId);

        return successResponse(res, 200, "Friends fetched", friends);
    } catch (error) {
        next(error);
    }
};


exports.getFriend = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id: friendId } = req.params

        const friend = await getFriendService(userId, friendId);

        return successResponse(res, 200, "Friend fetched", friend);
    } catch (error) {
        next(error);
    }
};



exports.blockUser = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { targetUserId } = req.body;

        await blockUserService(userId, targetUserId);
        await publishRelationshipChange(userId, targetUserId);

        return successResponse(res, 200, "User blocked");
    } catch (error) {
        next(error);
    }
};



exports.unblockUser = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { targetUserId } = req.body;

        await unblockUserService(userId, targetUserId);
        await publishRelationshipChange(userId, targetUserId);

        return successResponse(res, 200, "User unblocked");
    } catch (error) {
        next(error);
    }
};


exports.getBlockedUsers = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const users = await getBlockedUsersService(userId);

        return successResponse(res, 200, "Blocked users fetched", users);
    } catch (error) {
        next(error);
    }
};


exports.getFriendshipStatus = async (req, res, next) => {

    try {
        
        const {id:userId} = req.user
        const {id: otherUserId} = req.params

        const status = await getFriendshipStatusService(userId, otherUserId)

        return successResponse(res, 200, 'Friendship status fetched', status)

    } catch (error) {
        next(error)
    }
}
