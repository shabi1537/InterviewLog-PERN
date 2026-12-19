# Interview access policy (EXP-01)

The authenticated user's `id`, role and college determine access. Request bodies and query strings cannot assign ownership, college or moderation status. All interview ID routes reject malformed UUIDs with HTTP 400 before model access; missing authentication remains HTTP 401. A missing interview and an interview outside the caller's permitted scope both return HTTP 404.

| Surface | USER | ADMIN |
|---|---|---|
| `GET /api/interview-experiences/` and `/:id` | Own interviews in every status | Own interviews in every status |
| `GET /api/interview-experiences/college` and `/college/:id` | Only `APPROVED` interviews in own college | Only `APPROVED` interviews in own college |
| `POST /api/interview-experiences/` | Create own `PENDING` interview in own college | Same personal creation rule |
| `PATCH /api/interview-experiences/:id` | Edit own content; status becomes `PENDING`, rejection reason clears | Same personal ownership rule |
| `DELETE /api/interview-experiences/:id` | Delete own interview | Same personal ownership rule |
| `GET /api/admin/interviews/pending`, `/approved`, `/rejected`, `/pending/:id` | HTTP 403 | Status-specific moderation views |
| `PATCH /api/admin/interviews/:id/approve` or `/reject` | HTTP 403 | Review only a currently `PENDING` interview |
| `GET /api/user/me/stats` | Own counts across all statuses | Own counts across all statuses |

The owner edit rule follows the EXP-01 decision: changing content on an approved or rejected interview requires a new review. The status and content update share one conditional database write. Admin review also uses a conditional write (`status = PENDING`) so a second review cannot silently overwrite the first. An authorized admin can see pending and rejected content through admin endpoints; ordinary college discovery cannot.

## Evidence and limits

Before the fix, an isolated Express test and a live PostgreSQL HTTP check showed the college list returning `PENDING` instead of `APPROVED` interviews. An invalid UUID on interview detail returned a sanitized HTTP 500. After the fix, seven isolated access tests passed. The opt-in live HTTP suite on `interviewlog_migration_test` at `127.0.0.1:55432` passed discovery, status override, cursor pagination, detail isolation, owner writes, admin role and transition checks, and personal statistics. It cleaned up its eight interview, three user and one college fixture by exact ID. A separate final live check returned HTTP 400 with `INVALID_INTERVIEW_ID` for both owner and college detail routes.

The application has no mounted interview search API. Profile statistics are personal counts; they are not discovery. Existing BASE-03 synthetic accounts remain in the isolated database. The original application database, guard-test database and SMTP service were not used. Browser moderation UI, concurrent independent admin requests, and original database data were not exercised in EXP-01.
