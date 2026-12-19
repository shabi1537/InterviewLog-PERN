const { Op } = require('sequelize')
const db = require('../models')

const { User, Friendship } = db


// Get all users from same college (except me)

exports.getMyCollegeUsersService = async (currentUserId, collegeId) => {

  // All active college users except me
  const users = await User.findAll({
    where: {
      college_id: collegeId,
      is_active: true,
      id: { [Op.ne]: currentUserId },
    },
    attributes: ['id', 'full_name', 'branch', 'avatar_key'],
  })

  // My friends
  const friendships = await Friendship.findAll({
    where: {
      status: "ACCEPTED",
      [Op.or]: [
        { user_one: currentUserId },
        { user_two: currentUserId },
      ],
    },
    include: [
      {
        model: User,
        as: "userOne",
        attributes: ["id"],
      },
      {
        model: User,
        as: "userTwo",
        attributes: ["id"],
      },
    ],
  })

  // Extract friend IDs
  const friendIds = new Set(
    friendships.map(f =>
      f.userOne.id === currentUserId ? f.userTwo.id : f.userOne.id
    )
  )

  // Non-friend college users
  const people = users.filter(
    user => !friendIds.has(user.id)
  )

  return people
}




// Get single user from same college (not me)

exports.getSingleMyCollegeUserService = async (targetUserId, collegeId, currentUserId) => {
  console.log('ids', targetUserId, currentUserId)

  if (targetUserId === currentUserId) {
    const err = new Error("You cannot fetch your own profile here")
    err.statusCode = 400
    throw err
  }

  const user = await User.findOne({  //target user
    where: {
      id: targetUserId,
      college_id: collegeId,
    },
    attributes: {
      exclude: ['password'],
    },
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
    
  console.log('userrrr  :  ',user)
    return { user, connectionStatus: 'NONE' }
  }

  return {
    user,
    connectionStatus: friendship.status,
    friendshipId: friendship.id,
    senderId: friendship.sender_id,
    receiverId: friendship.receiver_id,
    loggedInUserId: currentUserId
  }

}
