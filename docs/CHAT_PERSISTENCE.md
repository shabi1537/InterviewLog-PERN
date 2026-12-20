# CHAT-01 conversation and message persistence

CHAT-01 uses the existing `Conversation` and `Message` Sequelize models. It does not install Socket.IO or change the schema. All HTTP routes below require the existing cookie authentication middleware.

| Method and path | Purpose |
| --- | --- |
| `POST /api/chat/conversations` with `targetUserId` | Create or reuse the canonical one-to-one conversation |
| `GET /api/chat/conversations` | List currently eligible conversations, newest activity first |
| `GET /api/chat/conversations/:id` | Fetch one authorized conversation |
| `GET /api/chat/conversations/:id/messages?page=1&limit=20` | Fetch history, with a maximum page size of 50 |
| `POST /api/chat/conversations/:id/messages` with `content` | Persist a message through the same service future sockets will call |

The server derives the sender from `req.user`. A conversation member ID comes from the stored conversation, never from a client payload. Every protected operation requires the exact accepted friendship and two active users. Pending, blocked, absent, inactive, unrelated and self relationships cannot chat. Blocking or unfriending stops new access and sends; it does not delete stored history. If the friendship is restored, the same conversation and history become accessible again. A previously soft-deleted conversation is reused and reactivated when an eligible pair starts it again.

Messages are trimmed, cannot be blank, and are limited to 2,000 UTF-16 code units. History sorts by creation time and then message ID, so pagination is deterministic for a stable dataset. New messages can shift offset-based pages; CHAT-02 should synchronize from the latest known message and handle overlapping pages. The database currently has no client-generated message key or unique retry key, so automatic client retries can duplicate a send. Reliable retry deduplication needs a separately reviewed message nonce and unique constraint before enabling automatic retry.

Sending runs in one PostgreSQL transaction: authorize while locking the conversation and accepted friendship, create a `SENT` message, update last-message fields, and atomically increment the recipient's unread counter. A failed step rolls back the transaction. `markDeliveredService` changes only the recipient's `SENT` message to `DELIVERED` after recipient acknowledgment. `markSeenService` requires recipient acknowledgment, changes that sender's `SENT`/`DELIVERED` messages to `SEEN`, and clears the recipient's unread counter in one transaction. Neither method permits status regression or a sender acknowledging their own outgoing message. The unread counter never decrements, so it cannot become negative through these methods.

CHAT-02 should authenticate the socket, call `getOrCreateConversationService` or `authorizedConversation` before joining a room, call `sendMessageService` before emitting a saved message, use `markDeliveredService` and `markSeenService` only on recipient acknowledgments, and call `getMessagesService` to synchronize after reconnection. Recheck authorization on every socket action because a friendship can change while a socket remains connected. Do not emit delivery or read state merely because the server accepted a send.

Focused offline tests: `cd backend; node --test tests/chat.test.js tests/friendship.test.js`. The opt-in real HTTP check is `backend/tests/integration/chat.live.cjs` and requires the approved isolated PostgreSQL target, verified identity, synthetic runtime secrets and explicit isolated runtime confirmation. It creates synthetic records and deletes only its exact fixture IDs. No original application database or real SMTP service is used.
