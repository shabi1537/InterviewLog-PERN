const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middlewares/auth.middleware");

const {
    sendFriendRequest,
    acceptFriendRequest,
    rejectFriendRequest,
    cancelSentFriendRequest,
    getPendingFriendRequests,
    getSentFriendRequests,
    getFriendsList,
    getFriend,
    blockUser,
    unblockUser,
    getBlockedUsers,
    unfriend,
    getFriendshipStatus,
} = require("../controllers/friendship.controller");

// All friendship routes require auth
router.use(authMiddleware);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bodyId = (key) => (req, res, next) => {
    if (typeof req.body?.[key] !== 'string' || !uuid.test(req.body[key])) {
        const error = new Error(`Invalid ${key}`);
        error.statusCode = 400;
        return next(error);
    }
    next();
};
const paramId = (req, res, next) => {
    if (!uuid.test(req.params.id)) {
        const error = new Error('Invalid id');
        error.statusCode = 400;
        return next(error);
    }
    next();
};

// Requests
router.post("/request", bodyId('receiverId'), sendFriendRequest);
router.get("/requests/incoming", getPendingFriendRequests);
router.get("/requests/sent", getSentFriendRequests);

//unfriend
router.post("/unfriend", bodyId('targetUserId'), unfriend);


// Request actions
router.patch("/request/:id/accept", paramId, acceptFriendRequest);
router.patch("/request/:id/reject", paramId, rejectFriendRequest);
router.delete("/request/:id/cancel", paramId, cancelSentFriendRequest);

// Friends
router.get("/", getFriendsList);



// Blocking
router.post("/block", bodyId('targetUserId'), blockUser);
router.post("/unblock", bodyId('targetUserId'), unblockUser);
router.get("/blocked", getBlockedUsers);


//friendship status 
router.get("/status/:id", paramId, getFriendshipStatus)
router.get("/:id", paramId, getFriend);

module.exports = router;
