# CHAT-02 real-time chat

Socket.IO 4.8.3 shares the existing Express HTTP server. The server authenticates the `access_token` HTTP-only cookie during the handshake, loads the user from PostgreSQL, and joins only the server-controlled `user:<id>` room. Both REST and Socket.IO use the same frontend origin allowlist. `allowRequest` enforces browser origins for WebSocket upgrades as well as polling. Non-browser clients without an `Origin` header still need a valid cookie. The frontend uses `VITE_API_URL` for REST and derives the Socket.IO origin from it.

## Events

| Client event and payload | Server response |
| --- | --- |
| `message:send` `{conversationId, content, clientMessageId}` | Ack `{ok, message, created}`; authorized participant sockets receive `message:new` only after commit |
| `message:delivered` `{messageId}` | Ack `{ok, changed}`; authorized participants receive `message:status` with `DELIVERED` only after recipient acknowledgment |
| `message:seen` `{conversationId, upToMessageId}` | Ack `{ok}`; authorized participants receive `conversation:seen` after read status and unread count commit |
| Server `session:expired` | Client calls the existing HTTP refresh endpoint and reconnects with refreshed cookies |
| Server `relationship:changed` | Both participants invalidate conversation data after block, unblock, or unfriend |

The server derives sender and recipient from the authenticated socket and stored conversation. It checks active account status, participant membership, accepted friendship, and token expiry on each sensitive event. Emission also rechecks recipients, so a stale socket cannot receive private messages after a block. The server schedules disconnection at access-token expiry. Logout disconnects the client socket and resets the existing RTK Query cache. The current stateless JWT design does not revoke an already issued access token on other devices immediately; it expires within the configured 15 minutes, while friendship and active-user checks still run on every chat action.

## Retry and persistence

Migration `0003-chat-client-message-id.js` adds nullable `messages.client_message_id` and a unique index on conversation, sender, and client ID. Old messages and HTTP sends without an ID remain compatible. Socket sends require a UUID. The Inbox retains the same ID after an uncertain acknowledgment and uses it for manual Retry. A duplicate returns the saved message without increasing unread counts; reusing that ID with different text is rejected. Socket.IO does not automatically resend a failed send.

PostgreSQL is the durable source. The Inbox loads REST history on selection and after reconnect, merges by persisted message ID, and listens for live events. Sender and receiver badges come from persisted unread counters. The authenticated connection manager acknowledges a `message:new` event when that browser actually receives it, including while the Inbox is closed. A user explicitly marks viewed messages as read; the request includes the latest observed incoming message ID. Newer arrivals remain unread. `SENT` means persisted, `DELIVERED` means the recipient acknowledged arrival, and `SEEN` means the recipient acknowledged reading. Neither status is inferred from the recipient merely being online.

The frontend Message buttons create or reuse the authorized conversation and navigate to `/inbox?conversation=<id>`. Blocking or unfriending notifies both participants, invalidates conversation data, and disables an unauthorized open chat. Stored history is retained and becomes accessible again only after friendship is restored.

## Verification and limits

The isolated live script `backend/tests/integration/chatSocket.live.cjs` requires the approved `127.0.0.1:55432` PostgreSQL target, explicit isolated runtime environment, and synthetic credentials. It verifies true WebSocket transport, cookie and origin rejection, two-user delivery, REST notification, retry deduplication, delivery/read status, unread cutoff, reconnect history, and blocked sends. It removes only its own exact fixture IDs. No real SMTP or original application database is used.

Browser UI interaction was not automated in CHAT-02. Socket.IO rooms and the in-process notification publisher are local to one Node.js process; a future multi-instance deployment needs an adapter and coordinated session handling. The Inbox uses offset-based older history pages, so messages inserted during paging may require a refresh; ID-based merging avoids duplicate display but cannot guarantee a perfect scrolling anchor. Optional presence and typing indicators were deferred.
