# Interview experience workflow (EXP-02)

The existing authenticated API separates personal interviews from college discovery. `GET /api/interview-experiences` and `GET /api/interview-experiences/:id` return the owner's records across moderation states. `GET /api/interview-experiences/college` and `/college/:id` return only approved records from the authenticated user's college. The frontend now uses the matching endpoint for each detail route and shows the owner's moderation status in the personal list.

Submission uses `POST /api/interview-experiences`, then opens the new owner's detail page after the server responds. An owner can edit with `PATCH /api/interview-experiences/:id`; content edits reset status to `PENDING` and clear any rejection reason. Deletion uses `DELETE /api/interview-experiences/:id` after confirmation. Failed actions show an error and keep the user on the current page.

The administrator dashboard queries pending, approved, and rejected lists by cursor. Selecting a pending item loads its detail. Approve sends `PATCH /api/admin/interviews/:id/approve`; reject sends `PATCH /api/admin/interviews/:id/reject` with one of the model's existing reasons: `Spam`, `Fake`, or `Abusive`. The backend validates that reason before writing. The admin service applies moderation only to pending records. RTK Query invalidates relevant list and detail caches after successful mutations. College and admin lists display the current server page so an edited or moderated record cannot remain in an accumulated stale local list.

The existing API has no endpoint for listing another person's interviews. The other-user profile now links to approved college discovery instead of trying to render an undefined collection. No model, migration, dependency, or authentication behavior was changed.

## Verification and safety

Run the normal offline suites with `npm.cmd test` in `backend` and `frontend`, and `npm.cmd run build` in `frontend`. The focused frontend test is `npm.cmd test -- src/pages/User/Experiences/experienceWorkflow.test.jsx`. The focused backend access suite is `node --test tests/experienceAccess.test.js`.

`backend/tests/integration/experienceWorkflow.live.cjs` is opt-in. It verifies connected database identity and requires `ISOLATED_RUNTIME_CONFIRM=I_AUTHORIZE_ISOLATED_RUNTIME`, `ISOLATED_RUNTIME_DB_NAME=interviewlog_migration_test`, database `interviewlog_migration_test`, role `interviewlog_test_user`, and `127.0.0.1:55432`. Supply the dedicated password from the external local credential source through process environment only. It creates one college, three synthetic users, and one interview, then cleans only those exact IDs. It starts Express on an ephemeral loopback port and does not invoke SMTP delivery. Do not run it against the original application database.

On 20 December 2026, the live run could not start: PostgreSQL 19.0 returned `Permission denied` while binding `127.0.0.1:55432`, including a retry with an explicit IPv4 listen address. `pg_isready` reported no response. No EXP-02 fixture was created. The script remains ready for an approved runtime where that isolated cluster can listen. A frontend production build or isolated tests do not substitute for a real database workflow.
