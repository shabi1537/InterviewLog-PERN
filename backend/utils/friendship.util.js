exports.normalizeUserPair = (userA, userB) => {
  if (userA === userB) {
    throw new Error("Cannot perform action on self");
  }

  return userA < userB
    ? { user_one: userA, user_two: userB }
    : { user_one: userB, user_two: userA };
};
