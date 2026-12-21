const { Op } = require('sequelize')
const db = require('../models')

const { User, College, Friendship } = db


// Get all users from same college (except me)

exports.getMyCollegeUsersService = async (currentUserId, collegeId, pagination = {}) => {
  // My friends
  const friendships = await Friendship.findAll({
    where: {
      status: "ACCEPTED",
      [Op.or]: [
        { user_one: currentUserId },
        { user_two: currentUserId },
      ],
    },
    attributes: ['user_one', 'user_two'],
  })

  // Extract friend IDs
  const friendIds = new Set(
    friendships.map(f => f.user_one === currentUserId ? f.user_two : f.user_one)
  )

  return User.findAll({
    where: {
      college_id: collegeId,
      is_active: true,
      id: { [Op.ne]: currentUserId, ...(friendIds.size ? { [Op.notIn]: [...friendIds] } : {}) },
    },
    attributes: ['id', 'full_name', 'branch', 'avatar_key'],
    order: [['full_name', 'ASC'], ['id', 'ASC']],
    ...pagination,
  })
}




// Get single user from same college (not me)

exports.getSingleMyCollegeUserService = async (targetUserId, collegeId, currentUserId) => {
  if (targetUserId === currentUserId) {
    const err = new Error("You cannot fetch your own profile here")
    err.statusCode = 400
    throw err
  }

  const user = await User.findOne({  //target user
    where: {
      id: targetUserId,
      college_id: collegeId,
      is_active: true,
    },
    attributes: ['id', 'full_name', 'branch', 'stream', 'start_date', 'end_date', 'avatar_key'],
    include: [{ model: College, as: 'college', attributes: ['id', 'name', 'state_name', 'district_name'] }],
  })

  if (!user) {
    const err = new Error('User not found in your college')
    err.statusCode = 404
    throw err
  }

  const friendship = await Friendship.findOne({
    where: {
      [Op.or]: [
        { user_one: user.id, user_two: currentUserId },
        { user_one: currentUserId, user_two: user.id },
      ]
    }
  })



  if (!friendship) {
    
    return { user, connectionStatus: 'NONE' }
  }

  return {
    user,
    connectionStatus: friendship.status,
    friendshipId: friendship.id,
    senderId: friendship.sender_id,
    receiverId: friendship.receiver_id,
    blockedBy: friendship.blocked_by,
    loggedInUserId: currentUserId
  }

}
