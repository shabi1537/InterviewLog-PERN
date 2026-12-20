# Administrator user listing (ADM-01)

`GET /api/admin/users` is the existing administrator user-management endpoint. The router first runs access-token authentication and then checks the role loaded from the user record. An unauthenticated request returns 401; an authenticated non-ADMIN request returns 403.

The endpoint accepts `limit` from 1 through 50 (default 10) and an optional cursor. It returns the established response envelope with `data.users` and `data.pagination` (`hasNextPage`, `safeLimit`, `nextCursor`). Rows are ordered by creation time and UUID descending. The cursor contains both values so users with the same creation timestamp are not skipped. Unknown or malformed query parameters return 400.

Each user contains only `id`, `full_name`, `email`, `role`, `is_active`, `college_id` and `createdAt`. Both the Sequelize selection and the response mapping use this allowlist. Password hashes, refresh tokens and other authentication material are excluded. No search, role changes, activation, deactivation or deletion operation is defined by the existing admin router or frontend. The current admin dashboard is for interview moderation; there is no mounted administrator user-management page. This task completes the existing API endpoint and leaves any new page or account-action policy for a separate decision.

## Verification

Focused isolated HTTP tests passed authenticated ADMIN access, ordinary-user and anonymous denial, pagination, query validation and secret exclusion. The authorized real HTTP check on `interviewlog_migration_test` at `127.0.0.1:55432` used one synthetic ADMIN and one USER. It passed login, role enforcement, actual user listing, cursor pagination and response-field checks. Both users and their college were deleted by exact ID. The original application database and SMTP service were not used.
