# Friendship workflow

All `/api/friends` routes require an authenticated user. Friendship rows store a canonical `user_one`/`user_two` pair, while `sender_id` and `receiver_id` retain the request direction. The database has a unique pair index. The supported states are `PENDING`, `ACCEPTED`, and `BLOCKED`; removing or rejecting a relationship deletes its row.

| Operation | Allowed actor | Result |
| --- | --- | --- |
| Send request | Either active user to another active user with no relationship | PENDING |
| Accept or reject | Pending request receiver | ACCEPTED or no relationship |
| Cancel | Pending request sender | No relationship |
| Unfriend | Either member of accepted pair | No relationship |
| Block | Either member, unless the other member already owns the block | BLOCKED, with `blocked_by` set |
| Unblock | The user in `blocked_by` | No relationship |

Unblocking removes the relationship. It does not restore a previously accepted friendship; a new request is needed. The blocker cannot overwrite another user's block. Conditional writes reject stale state changes.

`hasAcceptedFriendshipService(userId, otherUserId)` is the reusable authorization predicate for future conversation and socket handlers. It checks the exact canonical pair, `ACCEPTED` status, and both users' active flags. The future chat module must call it again for each authorized action; client state and prior checks are not sufficient.

FRI-01 offline checks: `cd backend; node --test tests/friendship.test.js`, then `cd ../frontend; npm.cmd run build`. Real database and HTTP verification remain pending while the approved isolated PostgreSQL listener at `127.0.0.1:55432` is unavailable. Do not use the original application database for this verification.
