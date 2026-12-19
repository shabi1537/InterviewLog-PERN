# Password recovery (AUTH-REC-01)

The existing `/reset-password?token=...` React route and `/api/auth` recovery endpoints are the primary flow. The existing `/api/password-reset/request`, `/verify/:token` and `/reset/:token` endpoints remain compatible adapters to the same service. There is one reset-token implementation.

1. The forgot-password form sends a normalized email to `POST /api/auth/forgot-password`. Known and unknown addresses receive the same public response. The request is limited to five attempts per IP per 15 minutes in each backend process.
2. For a known account, the service locks the user row, deletes older reset records for that email, generates a random 32-byte token, stores its SHA-256 digest in the existing `password_resets.token` text column, and sets a 15-minute expiry. No schema change is required.
3. The email helper receives its existing `{ to, subject, html }` argument. The link uses the configured `FRONTEND_URL`, not an incoming Host header, and opens `/reset-password?token=...`. The isolated runtime sends no email; focused tests can capture the message in process without logging the token.
4. The reset page reads the query token and checks it through the existing verification endpoint. Its form submits both password fields to `POST /api/auth/reset-password?token=...`. The server validates both fields independently of the browser.
5. The reset service hashes the presented token, checks its expiry, locks the matching account, conditionally consumes the record and updates the password hash in one transaction. It clears the stored refresh token and deletes all other reset records for that email. A second use fails. The page returns to the existing login route after success.

The reset link is a bearer credential. It is never returned by the API or written to application logs. Legacy raw-token records from the prior implementation are not recognized by the new digest lookup; any still-valid old link must be reissued. The in-memory rate limiter is per process, so a multi-instance deployment needs a shared limiter at its edge or gateway. A fixed minimum response time reduces obvious known-versus-unknown differences, but synchronous SMTP latency can still vary; a durable mail queue is a later deployment improvement. Production frontend hosting should set an appropriate referrer policy for URLs containing reset tokens.

Reset revokes stored refresh credentials. Existing stateless access JWTs can remain valid until their normal 15-minute expiry. No access-token blacklist or migration was introduced.

## Verification

The authorized live HTTP check used `interviewlog_migration_test` at `127.0.0.1:55432` after verifying connected identity. It captured mail only in the test process, checked the link and stored digest, compared known and unknown public responses, rejected invalid and expired tokens, consumed a valid token once, and confirmed old-password and old-refresh rejection plus new-password login. Its one user and college and any remaining reset records were removed by scoped identity. Three focused React tests covered form wiring and the query-string route. No real SMTP delivery or original application database connection occurred.
