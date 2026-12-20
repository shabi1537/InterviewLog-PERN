# BASE-03: isolated application runtime baseline

This document preserves the BASE-03 observations at the time they occurred. The profile-statistics 500 was repaired and verified in the later **USR-01 follow-up** section below; its earlier failure remains part of the historical baseline.

## Scope and evidence

DB-01B.2 was checkpointed locally as `fcda6a5260c8d6790dfb298607bec2096c5655b5`. BASE-03 used the approved isolated PostgreSQL 19.0 cluster at `127.0.0.1:55432`, database `interviewlog_migration_test`, role `interviewlog_test_user`, schema `public`. The original application database and the separate guard-test database were not accessed. Three synthetic users and colleges were created through real signup requests; their identifiers are listed below. No data was removed.

Evidence levels used below: **source** means code inspection; **offline** means mocked or isolated automated tests; **database** means the approved PostgreSQL target; **HTTP** means requests to the running Express server; **browser** means local headless Chrome rendering the running Vite app. A successful HTTP response does not establish a complete browser workflow.

## Actual runtime architecture

`frontend/src/main.jsx` mounts React, Redux `Provider`, `AuthBootstrap`, and `App`; `App` renders the browser router. Redux stores authentication state and RTK Query state. `frontend/src/services/baseApi.js` sends cookie-bearing requests to its hard-coded `http://localhost:5000/api` base URL and tries `/auth/refresh` on selected 401 codes. The separate Axios client reads `VITE_API_URL`. Vite serves the existing frontend on `localhost:5173` for this verification.

`backend/server.js` imports the existing Express app, authenticates Sequelize, verifies the isolated target when explicitly enabled, initializes mail diagnostics, then listens. `app.js` registers JSON and URL-encoded parsing, CORS, cookies, seven routers and the error middleware. Route controllers call existing services; the services use the eight registered Sequelize models and associations from `models/index.js`. There are no mounted conversation or message routes even though `chat.service.js` exists. Normal startup does not synchronize or migrate schema.

```text
Chrome -> Vite/React -> RTK Query or Axios -> Express middleware/routes
       -> controller -> service -> Sequelize models -> PostgreSQL
       <- JSON response and cookies <- Redux state / rendered route
```

## Isolated startup and safety

Run only after separately confirming that the database and role belong to the disposable target. The external credential file location is recorded in the ignored `.local-postgres-db01b2/local-target.json` manifest; its contents must not be printed or copied to source. Set process-level `DB_HOST=127.0.0.1`, `DB_PORT=55432`, `DB_NAME=interviewlog_migration_test`, `DB_USER=interviewlog_test_user`, and `DB_PASS` from that dedicated credential source. Set fresh synthetic `JWT_SECRET` and `REFRESH_SECRET`, `PORT=5000`, `FRONTEND_URL=http://localhost:5173`, and the required SMTP configuration to dummy loopback values. Set `ISOLATED_RUNTIME_CONFIRM=I_AUTHORIZE_ISOLATED_RUNTIME` and `ISOLATED_RUNTIME_DB_NAME=interviewlog_migration_test`.

With those values in the process environment, `node server.js` uses the existing entry point. The explicit mode checks configured name and loopback host, verifies the *connected* database/role/schema/address/port/privileges before listening, binds to `127.0.0.1`, and never creates or uses a Nodemailer transport. Normal mode retains its existing SMTP behavior. Start the frontend with `VITE_API_URL=http://localhost:5000/api` and `npm.cmd run dev -- --host localhost --port 5173 --strictPort`. The RTK Query URL is currently hard-coded to port 5000, so changing only `VITE_API_URL` does not retarget RTK Query. No `.env` file was edited; dotenv reported zero/two injected variables during checks, while the required process values took precedence.

`tests/integration/runtime.smoke.cjs` is opt-in and must run only with the same isolated backend settings and a running backend. It checks connected identity again, sends real HTTP requests, and creates a new synthetic account through the existing signup API. It leaves that exact record and its college for review. Do not run it on a shared or original database. The normal `npm.cmd test` remains offline.

## Backend API endpoint inventory

All paths below are the full Express mounts from `app.js`. `A` means `authMiddleware`; `R` means `adminMiddleware`; `V(name)` means the named Joi validation middleware. Group-level guards apply to every row in that group. Responses are the controller's intended success behavior unless an observed defect is called out. The global error middleware returns sanitized JSON for handled errors. `—` means no frontend consumer was found in the active service definitions.

### Authentication: `/api/auth`

| Method and path | Controller | Guards / validation | Service and models | Frontend consumer | Intended response |
|---|---|---|---|---|---|
| POST `/api/auth/signup` | `signup` | V(signupSchema) | `auth.service`; User, College | `authApi.signup` | 201 account created |
| POST `/api/auth/login` | `login` | V(loginSchema) | `auth.service`; User | `authApi.login` | 200 user data and auth cookies |
| POST `/api/auth/logout` | `logout` | A | User | `authApi.logout` | 200, cookies cleared |
| POST `/api/auth/forgot-password` | `forgotPassword` | V(forgotPasswordSchema) | `auth.service`; User, PasswordReset; email | `authApi.forgotPassword` | Success or handled error |
| POST `/api/auth/reset-password` | `resetPassword` | V(resetPasswordSchema) | `auth.service`; User, PasswordReset | `authApi.resetPassword` | Success or handled error |
| POST `/api/auth/change-password` | `changePassword` | A, V(changePasswordSchema) | `auth.service`; User | — | Success or handled error |
| GET `/api/auth/me` | `getMe` | A | `auth.service`; User | `authApi.getMe` | 200 user object in `data` |
| POST `/api/auth/refresh` | `refresh` | Cookie | `auth.service`; User | `baseApi` refresh | 200, rotated cookies |
| GET `/api/auth/verify-email` | `verifyEmail` | Query token | `auth.service`; EmailVerification, User, College | `authApi.verifyEmail` | 200 verified or handled error |

### Interview experiences: `/api/interview-experiences`

All rows use A and `interviewExperiences.service` with Interview, User and College where applicable.

| Method and path | Controller | Extra validation | Frontend consumer | Intended response |
|---|---|---|---|---|
| GET `/api/interview-experiences/` | `getMyInterviewExperiences` | — | `experienceApi.getMyExperiences` | 200 own list |
| GET `/api/interview-experiences/college` | `getMyCollegeInterviewExperiences` | — | `experienceApi.getAllCollegeExperiences` | 200 college list |
| GET `/api/interview-experiences/college/:id` | `getSingleCollegeInterviewExperience` | — | `experienceApi` detail query | 200 detail or handled error |
| GET `/api/interview-experiences/:id` | `getSingleInterviewExperience` | — | `experienceApi` own detail query | 200 detail or handled error |
| POST `/api/interview-experiences/` | `createInterviewExperience` | V(createExperienceSchema) | `experienceApi` create mutation | Created experience or handled error |
| DELETE `/api/interview-experiences/:id` | `deleteInterviewExperience` | — | `experienceApi` delete mutation | Deleted or handled error |
| PATCH `/api/interview-experiences/:id` | `updateInterviewExperience` | V(updateExperienceSchema) | `experienceApi` update mutation | Updated or handled error |

### User: `/api/user`

All rows use A and `user.service` with User, College and Interview where applicable.

| Method and path | Controller | Extra validation | Frontend consumer | Intended response |
|---|---|---|---|---|
| GET `/api/user/me` | `getUserProfile` | — | `userApi.getProfile` | 200 profile |
| GET `/api/user/me/stats` | `getUserStats` | — | `userApi.getMyStats` | Intended 200 counts; observed 500 |
| PATCH `/api/user/me` | `updateUserProfile` | V(updateUserSchema) | `userApi.updateUser` | 200 profile |
| PATCH `/api/user/me/change-password` | `changePassword` | V(changePasswordSchema) | `userApi.changePassword` | 200 confirmation |
| PATCH `/api/user/me/deactivate` | `deactivateAccount` | V(deactivateAccountSchema) | `userApi.deactivateAccount` | 200 confirmation |
| DELETE `/api/user/me/delete` | `deleteAccount` | V(deleteAccountSchema) | `userApi.deleteAccount` | 200 confirmation |

### Password reset: `/api/password-reset`

These public routes use `passwordReset.service` with User and PasswordReset.

| Method and path | Controller | Validation | Frontend consumer | Intended response |
|---|---|---|---|---|
| POST `/api/password-reset/request` | `requestPasswordReset` | V(passwordResetRequestSchema) | —; `ForgotPassword` form is a TODO | Success or handled error |
| GET `/api/password-reset/verify/:token` | `verifyPasswordResetToken` | — | — | 200 valid or handled error |
| POST `/api/password-reset/reset/:token` | `resetPassword` | V(passwordResetSchema) | `ResetPassword` page | 200 reset or handled error |

### College people: `/api/college-people`

Both routes use A and `collegeUsers.service` with User and Friendship.

| Method and path | Controller | Frontend consumer | Intended response |
|---|---|---|---|
| GET `/api/college-people/` | `getMyCollegeUsers` | `collegeUsersApi` list | 200 same-college list |
| GET `/api/college-people/:id` | `getSingleMyCollegeUser` | `collegeUsersApi` detail | 200 safe detail or handled error |

### Friendship: `/api/friends`

All routes use A and `friendship.service` with User and Friendship. There is no route-level Joi validator in this router.

| Method and path | Controller | Frontend consumer | Intended response |
|---|---|---|---|
| POST `/api/friends/request` | `sendFriendRequest` | `friendshipApi` mutation | Request sent or handled error |
| GET `/api/friends/requests/incoming` | `getPendingFriendRequests` | `friendshipApi` query | 200 incoming list |
| GET `/api/friends/requests/sent` | `getSentFriendRequests` | `friendshipApi` query | 200 sent list |
| POST `/api/friends/unfriend` | `unfriend` | `friendshipApi` mutation | Unfriended or handled error |
| PATCH `/api/friends/request/:id/accept` | `acceptFriendRequest` | `friendshipApi` mutation | Accepted or handled error |
| PATCH `/api/friends/request/:id/reject` | `rejectFriendRequest` | `friendshipApi` mutation | Rejected or handled error |
| DELETE `/api/friends/request/:id/cancel` | `cancelSentFriendRequest` | `friendshipApi` mutation | Cancelled or handled error |
| GET `/api/friends/` | `getFriendsList` | `friendshipApi` query | 200 friends list |
| POST `/api/friends/block` | `blockUser` | `friendshipApi` mutation | Blocked or handled error |
| POST `/api/friends/unblock` | `unblockUser` | `friendshipApi` mutation | Unblocked or handled error |
| GET `/api/friends/blocked` | `getBlockedUsers` | `friendshipApi` query | 200 blocked list |
| GET `/api/friends/status/:id` | `getFriendshipStatus` | Consumer commented out | Intended 200 status; source defect |
| GET `/api/friends/:id` | `getFriend` | `friendshipApi` detail | 200 friend detail or handled error |

### Administration: `/api/admin`

All rows use A then R. They call `admin.service` with Interview, User and College where applicable, except `/users`, whose controller is empty.

| Method and path | Controller | Frontend consumer | Intended response |
|---|---|---|---|
| GET `/api/admin/interviews/pending` | `getPendingExperiences` | `adminApi` query | 200 pending list |
| GET `/api/admin/interviews/approved` | `getApprovedExperiences` | `adminApi` query | 200 approved list |
| GET `/api/admin/interviews/rejected` | `getRejectedExperiences` | `adminApi` query | 200 rejected list |
| GET `/api/admin/interviews/pending/:id` | `getSinglePendingExperience` | `adminApi` detail | 200 detail or handled error |
| PATCH `/api/admin/interviews/:id/approve` | `approveExperience` | `adminApi` mutation | 200 approval or handled error |
| PATCH `/api/admin/interviews/:id/reject` | `rejectExperience` | `adminApi` mutation | 200 rejection or handled error |
| GET `/api/admin/users` | `getAllUsers` | — | No response in current controller; authorized request can hang |

## Observed backend HTTP and browser results

The opt-in HTTP smoke check exercised real signup (201), login (200 with access/refresh cookies), `/auth/me` (200), `/user/me` (200), college people (200), own and college interview lists (200), and friends list (200). Anonymous protected/admin requests returned 401; malformed access token returned `INVALID_TOKEN`; an ordinary user received 403 at `/admin/users`. Invalid login input returned 400. Unknown API paths returned Express's 404 HTML, not the JSON error envelope. The backend allowed the isolated frontend origin in its CORS response. `/user/me/stats` returned 500. No password hash or refresh token appeared in the checked `/auth/me` response.

Headless Chrome rendered `/`, `/login`, and `/signup` from the running Vite server. Unauthenticated `/profile` and `/admin/dashboard` rendered the login page after route protection. A login-page screenshot is retained in the ignored local verification directory. Browser checks used a closed loopback proxy for nonlocal requests because the existing CSS imports Google Fonts. Authenticated form interaction and browser console/network tracing were not performed; the real signup/login evidence is HTTP-level. Vite startup and a screenshot alone do not establish all frontend workflows.

## Runtime feature status

| Feature | Status | Evidence and stopping point |
|---|---|---|
| Public navigation | WORKING WITH LIMITATIONS | Browser home/login/signup render; Home links to an absent `/submit-experience` route (source) |
| Registration | WORKING WITH LIMITATIONS | Real HTTP signup creates User and College; frontend signup page renders, form submission not browser-tested |
| Email verification | PARTIALLY WORKING | Route/service and page exist; signup currently creates User directly and does not send verification mail (source) |
| Login | WORKING WITH LIMITATIONS | Real HTTP login and cookies pass; login form renders, browser form submission not tested |
| Session restoration | PARTIALLY WORKING | `/auth/me` works with real cookie; guest browser bootstrap redirects; authenticated reload not tested |
| Logout | NOT VERIFIED | Route and frontend mutation exist; no live logout request |
| Password recovery | BROKEN | `ForgotPassword` submit is a TODO. Reset service writes fields absent from PasswordReset model and uses positional `sendEmail`, while mail utility expects one options object. Reset page expects a route token but router declares `/reset-password` without `:token`; its relative Axios URL targets Vite, which has no API proxy |
| User profile | WORKING WITH LIMITATIONS | Real `/user/me` returns 200; profile page behind guard not browser-tested |
| Profile statistics | BROKEN | Real `/user/me/stats` returns 500; `user.service.js` uses `Interview.count` without importing Interview |
| College selection / people | PARTIALLY WORKING | Signup created colleges; authenticated people list returned 200; frontend selection not browser-tested |
| Interview listings | PARTIALLY WORKING | Real own/college empty lists returned 200; rendered list not browser-tested |
| Interview submission and details | NOT VERIFIED | Routes and pages exist; no mutation/detail HTTP or browser test |
| Interview moderation | NOT VERIFIED | Admin routes and page exist; no synthetic admin workflow |
| Administrator users | BROKEN | `GET /api/admin/users` controller body is empty; ordinary-user denial verified, authorized response not exercised |
| Friendship operations | PARTIALLY WORKING | Friends list returned 200; transitions not tested; status service refers to undefined `findByPk` (source) |
| Conversations and messaging | BACKEND ONLY | Models and `chat.service.js` exist; no mounted routes; Inbox renders only `hello` (source) |
| Protected routing | WORKING WITH LIMITATIONS | Anonymous profile redirects to login in Chrome; authenticated page rendering not tested |
| Administrator routing | WORKING WITH LIMITATIONS | Anonymous admin route redirects in Chrome; ordinary user denied API access; admin browser route not tested |

Confirmed defects are the live 500 statistics endpoint and source-level undefined identifiers/empty handlers stated above. Suspected frontend integration gaps, including the hard-coded RTK URL and missing Home route, require separate implementation review. Do not treat untested mutations as broken solely because they were not exercised.

### Focused follow-up inventory

| Feature / priority | Frontend and backend evidence | Endpoint and models | Cause and dependency | Later task |
|---|---|---|---|---|
| Profile statistics / high | `userApi.js`, `user.service.js`; real HTTP 500 | GET `/api/user/me/stats`; User, Interview | Confirmed missing `Interview` import in service | Focused statistics regression and fix |
| Password recovery / high | `ForgotPassword.jsx` has TODO submit; `ResetPassword.jsx` uses absent route param and relative Axios URL; `passwordReset.service.js` uses undeclared model fields and wrong mail call | `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/password-reset/*`; User, PasswordReset | Confirmed source mismatches; needs isolated mail and reviewed data flow before live mutation testing | Focused recovery workflow review and tests |
| Admin user listing / medium | `admin.controller.js` has empty `getAllUsers`; ordinary user got HTTP 403 | GET `/api/admin/users`; User | Authorized handler has no response; admin success path needs synthetic admin fixture | Focused admin API implementation |
| Friendship status / medium | `friendship.service.js` refers to undefined `findByPk`; frontend consumer is commented out | GET `/api/friends/status/:id`; User, Friendship | Confirmed source error; status behavior needs separate tests | Focused friendship status fix |
| Messaging / medium | `Inbox.jsx` is placeholder; `chat.service.js` has model operations but no mounted router | No HTTP endpoint; Conversation, Message, Friendship | API contract and UI workflow need separate design review | Messaging implementation task |
| Public navigation / low | `Home.jsx` links `/submit-experience`, absent from `router.jsx`; browser home rendered | Frontend route only | Confirmed broken link; intended destination needs confirmation | Focused navigation correction |

The remaining unverified interview, friendship, administration, session-expiry, and authenticated-browser actions require scoped synthetic fixtures and tests before they can be classified as working or broken. The working read paths above provide a baseline for those later tasks.

## Fixtures and database integrity

| Synthetic user ID | Synthetic email | College |
|---|---|---|
| `c98047ff-e8af-4342-8609-2e940a75d63b` | `base03-83a1c2cf-ec9@example.invalid` | `BASE03 College 83a1c2cf-ec9` |
| `f83987ca-d4ee-411f-b299-6418f4b3989e` | `base03-f4a68779-c5f@example.invalid` | `BASE03 College f4a68779-c5f` |
| `cf649db7-e2bd-4572-9ec6-8f358337666a` | `base03-38cf9eab-698@example.invalid` | `BASE03 College 38cf9eab-698` |

The first two accounts were retained after smoke-script expectation failures; the third completed the full smoke sequence. Credentials and cookies were not saved or printed. Before runtime: all application table row counts were zero. After runtime: `users=3`, `colleges=3`, all other application tables `0`. The catalog still showed the same eight application tables, `SequelizeMeta` with one `0001-initial-schema.js` record, 82 total columns including history, 96 PostgreSQL 19 constraints, 20 indexes, and 22 enum-label rows. No automatic migration or synchronization was observed.

## Verification commands and results

| Command | Exit | Result |
|---|---:|---|
| Backend `npm.cmd test` | 0 | 45 passed, 0 failed, 0 skipped; offline |
| Backend `npm.cmd run migrate:inspect` | 0 | Listed initial migration without a connection |
| Backend `npm.cmd run test:postgres` | 0 | 12 passed, 0 failed, 0 skipped on approved PostgreSQL |
| Backend `node tests/integration/runtime.smoke.cjs` | 1, 1, then 0 | Historical BASE-03 run: two harness expectation stops, then a completed sequence that recorded the stats 500. The smoke assertion has since been tightened to exit 1 on that defect; its next run is part of USR-01. |
| Frontend `npm.cmd test` | 0 | 10 passed, 0 failed, 0 skipped |
| Frontend `npm.cmd run build` | 0 | Production build passed with chunk-size warning |
| Frontend `npm.cmd run lint` | 1 | Existing 83 errors and 3 warnings; no frontend source changed |
| Changed backend JavaScript `node --check` | 0 | Passed |
| `git diff --check` | 0 | Passed |

The live backend used `node server.js` on loopback port 5000; Vite used `npm.cmd run dev -- --host localhost --port 5173 --strictPort`. Both were stopped after verification. The isolated PostgreSQL cluster remains running; no existing PostgreSQL service was stopped. Headless Chrome rendered the listed routes with nonlocal requests routed to a closed loopback proxy.

## Remaining limits and next work

SMTP delivery was intentionally disabled in isolated mode and is not verified. Authentication expiry and refresh, administrator success paths, mutation workflows, browser-authenticated navigation, and end-to-end password recovery remain unverified. The original database needs its own separately authorized adoption work. At the BASE-03 checkpoint, the profile-statistics 500 and password recovery mismatch were the leading focused tasks; USR-01 has since repaired statistics as documented below. Assess missing routes and unfinished messaging separately. Do not turn BASE-03 diagnosis into broad feature changes.

## USR-01 follow-up: profile statistics repaired

The historical BASE-03 real HTTP result for `GET /api/user/me/stats` was 500 with the sanitized `INTERNAL_ERROR` response. USR-01 independently reproduced the same real HTTP failure and confirmed the cause in `backend/services/user.service.js`: `getUserStatsService` used `Interview.count` without obtaining the existing `Interview` model from `../models`. The sole production correction adds `Interview` to that established model destructuring. Route, controller, authentication, query conditions, response keys, database schema and frontend source are unchanged.

The existing contract is HTTP 200 with `success: true`, message `User Stats Fetched`, and numeric `data.total`, `data.approved`, `data.pending`, `data.rejected`. Every query filters by the authenticated user's `user_id`; the latter three also filter by their matching status. `frontend/src/services/userApi.js` defines `getMyStats` for this path, but no current profile component invokes its generated hook. The response shape remains compatible with that API definition.

The focused offline test exercised the real Express route and service with isolated model methods. Before the correction, empty and populated cases failed with HTTP 500. After it, all five focused tests passed: zero counts and exact query filters; populated counts excluding another user's records; missing and invalid authentication; and sanitized handling of a model-query failure.

The approved live check reused two BASE-03 synthetic users. Before insertion, an authenticated request returned all four zeros. Four temporary synthetic Interview rows were then inserted: one `APPROVED`, one `PENDING`, and one `REJECTED` for the viewer, plus one `APPROVED` for another user. Real HTTP returned `{total:3, approved:1, pending:1, rejected:1}` for the viewer and `{total:1, approved:1, pending:0, rejected:0}` for the other user. A viewer request carrying the other user's ID as a query parameter still returned the viewer's counts. Missing and invalid tokens returned 401. The four exact interview IDs were deleted by the live script and cleanup reported 4 deleted. A rerun of the BASE-03 smoke command returned exit 0 with statistics 200; its one newly created synthetic user and college were deleted by exact identity after inspection.

Post-cleanup catalog verification showed the original three BASE-03 users and colleges, zero interviews and other application rows, the same eight tables, one `0001-initial-schema.js` history row, 82 total columns including history, 96 constraints, 20 indexes and 22 enum-label rows. The original application database and guard-test database were not accessed. SMTP remained disabled in the explicitly isolated backend. No migration or dependency changed.

Final USR-01 regression commands passed: backend `npm.cmd test` 50/50, PostgreSQL `npm.cmd run test:postgres` 12/12, frontend `npm.cmd test` 10/10, frontend `npm.cmd run build`, offline `npm.cmd run migrate:inspect`, changed-file JavaScript syntax checks, and `git diff --check`. The focused live script and the corrected `npm.cmd run test:runtime` each exited 0. The historical pre-fix focused test exited 1 with its two expected 500 assertions, and the pre-fix real HTTP request returned 500; those failures are retained as evidence of the regression test's signal.

## EXP-01 follow-up: interview visibility and review

The existing college discovery list selected `PENDING` interviews, while its detail route selected `APPROVED`. The pre-fix isolated HTTP test and authorized PostgreSQL HTTP run reproduced that mismatch. The list now filters `APPROVED` with the authenticated college ID. Owner content edits now set status to `PENDING` and clear rejection reason, as explicitly requested for re-review. Owner, college and admin interview ID routes validate UUID format. Admin review transitions use a conditional `PENDING` update. Successful response contracts, models, schema, frontend and dependencies are unchanged; malformed interview IDs now return HTTP 400 instead of HTTP 500.

The post-fix opt-in live HTTP suite passed against the approved isolated database and cleaned eight interview, three user and one college synthetic fixtures by exact ID. Final real HTTP malformed-ID checks returned 400. The existing USR-01 live check and BASE-03 runtime smoke also passed after the service changes; their temporary records were cleaned by exact ID. Final EXP-01 regressions passed: backend offline 57/57, PostgreSQL integration 12/12, frontend 10/10, frontend production build, migration inspection, changed JavaScript syntax checks and `git diff --check`. Final read-only PostgreSQL identity showed the approved database and role on port 55432; row counts were three retained BASE-03 users, three retained colleges and zero interviews. The isolated backend was stopped after live verification. See [INTERVIEW_ACCESS_POLICY.md](INTERVIEW_ACCESS_POLICY.md) for the route matrix, detailed evidence and remaining limits.

## ADM-01 follow-up: administrator users endpoint

The historical BASE-03 finding that `GET /api/admin/users` had an empty controller is now resolved. ADM-01 added a bounded, allowlisted user list behind the existing backend ADMIN middleware. A focused isolated HTTP test and an authorized PostgreSQL HTTP run passed, including administrator access, ordinary-user and anonymous denial, pagination and exclusion of password and refresh-token fields. The two synthetic users and their college were removed by exact ID. No administrator user-management page or account-action route exists in the current application; those remain outside this endpoint repair. See [ADMIN_USERS.md](ADMIN_USERS.md).
