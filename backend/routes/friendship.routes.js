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

// Requests
router.post("/request", sendFriendRequest);
router.get("/requests/incoming", getPendingFriendRequests);
router.get("/requests/sent", getSentFriendRequests);

//unfriend
router.post("/unfriend", unfriend);


// Request actions
router.patch("/request/:id/accept", acceptFriendRequest);
router.patch("/request/:id/reject", rejectFriendRequest);
router.delete("/request/:id/cancel", cancelSentFriendRequest);

// Friends
router.get("/", getFriendsList);



// Blocking
router.post("/block", blockUser);
router.post("/unblock", unblockUser);
router.get("/blocked", getBlockedUsers);


//friendship status 
router.get("/status/:id", getFriendshipStatus)
router.get("/:id", getFriend);

module.exports = router;
