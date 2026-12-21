# API-01 mounted contract inventory

Source: `backend/app.js`, all nine files in `backend/routes/`, their controllers and services, and `frontend/src/services/` on 21 December 2026. This is a source audit, not a claim that every route was exercised against PostgreSQL.

**Conventions.** Every path below begins with `/api`. `Public` means no access cookie is required; `User` means `authMiddleware` resolves an active account; `Admin` adds `adminMiddleware`. Except for the three resume redirects, successful REST responses use `{ success: true, message, data }`; errors use `{ success: false, message, ... }`. `data` is `null` for action-only responses. IDs in paths are UUIDs where route validation or service policy requires them. `W` = source contract and frontend consumer aligned; `F` = API-01 correction; `L` = mounted legacy or fallback route without a production frontend consumer. A `W` classification does not imply live verification of that route.

## Authentication and recovery

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| POST `/api/auth/signup` | Public; signup body with canonical `college_id` | `signup` → `signupService` | `signup` → SignUp | W |
| POST `/api/auth/login` | Public; email, password | `login` → `loginService`; sets cookies | `login` → Login | W |
| POST `/api/auth/logout` | Public cookie endpoint; refresh cookie if present | `logout` → token invalidation in controller; clears cookies | `logout` → LogoutModal | W |
| POST `/api/auth/forgot-password` | Public, rate limited; email | `forgotPassword` → `forgotPasswordService` | `forgotPassword` → ForgotPassword | W |
| POST `/api/auth/reset-password` | Public; query `token`, body `newPassword`, `confirmPassword` | `resetPassword` → `resetPasswordService` | `resetPassword` → ResetPassword | W |
| POST `/api/auth/change-password` | User; `oldPassword`, `newPassword` | `changePassword` → `changePasswordService`; clears cookies | None; older route, account page uses `/user/me/change-password` | F, L |
| GET `/api/auth/me` | User; no body | `getMe` → `getMeService` | `getMe` → AuthBootstrap; also socket reconnection session check | W |
| POST `/api/auth/refresh` | Public cookie endpoint; refresh cookie | `refresh` → `refreshService`; rotates cookies | Central `baseApi` refresh path | W |
| GET `/api/auth/verify-email` | Public; query `token` | `verifyEmail` → `verifyEmailService` | `verifyEmail` → AccountCreationVerifyEmail | W |
| POST `/api/auth/resend-email` | Public, rate limited; email | `resendEmail` → `resendEmailService` | `resendEmail` → AccountCreationEmailSent | W |
| POST `/api/password-reset/request` | Public, rate limited; email | `requestPasswordReset` → `requestPasswordResetService` | None; parallel recovery route | L |
| GET `/api/password-reset/verify/:token` | Public; token path segment | `verifyPasswordResetToken` → `verifyPasswordResetTokenService` | `verifyResetToken` → ResetPassword | W |
| POST `/api/password-reset/reset/:token` | Public; token path segment and new/confirm passwords | `resetPassword` → `resetPasswordService` | None; parallel recovery route | L |

## Owner profile and college directory

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| GET `/api/user/me` | User; identity from cookie | `getUserProfile` → `getUserProfileService` | `getProfile` → Me, EditProfile | W |
| GET `/api/user/me/stats` | User; identity from cookie | `getUserStats` → `getUserStatsService`; `{total, approved, pending, rejected}` | `getMyStats` → Me | W |
| PATCH `/api/user/me` | User; allowed profile fields only | `updateUserProfile` → `updateUserProfileService` | `updateUser` → EditProfile | W |
| PATCH `/api/user/me/change-password` | User; old/new passwords | `changePassword` → `changePasswordService`; clears cookies | `changePassword` → ChangePassword | W |
| PATCH `/api/user/me/deactivate` | User; password | `deactivateAccount` → `deactivateAccountService`; clears cookies | `deactivateAccount` → DeactivateAccount | W; no live destructive check |
| DELETE `/api/user/me/delete` | User; password | `deleteAccount` → `deleteAccountService`; clears cookies | `deleteAccount` → DeleteAccount | W; no live destructive check |
| GET `/api/colleges` | Public, rate limited; `q` or `state`/`district`, optional `limit` 1–30 and opaque `cursor` | `listColleges` → `listCollegesService`; `data.items`, `hasMore`, `nextCursor` | `getColleges` → CollegeCombobox in SignUp | W; COL-01 cursor retained |
| GET `/api/college-people` | User; optional `limit` 1–51, nonnegative `offset` | `getMyCollegeUsers` → `getMyCollegeUsersService` | `getCollegePeoples` → FindPeople | W |
| GET `/api/college-people/:id` | User, active same-college target other than self; UUID | `getSingleMyCollegeUser` → `getSingleMyCollegeUserService` | `getSingleCollegePeople` → UserPage | W |

## Interview experiences and protected resumes

All routes in this group require an active user. The `:id` routes validate the interview UUID. Owner routes constrain by authenticated user ID. College routes return approved experiences for the authenticated user's college. Resume routes return **302 to a short-lived authorized URL**, not the JSON envelope. Create/update accept JSON or an optional PDF `resume` multipart field; update also accepts `remove_resume`.

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| GET `/api/interview-experiences` | User, owner list | `getMyInterviewExperiences` → `getMyInterviewExperiencesService` | `getMyExperiences` → Me | W |
| GET `/api/interview-experiences/college` | User, approved same-college; `limit`, `cursor` | `getMyCollegeInterviewExperiences` → `getMyCollegeInterviewExperiencesService` | `getAllCollegeExperiences` → AllCollegeExperiences | W |
| GET `/api/interview-experiences/college/:id` | User, approved same-college | `getSingleCollegeInterviewExperience` → `getSingleCollegeInterviewExperienceService` | `getSingleExperienceOfCollege` → ViewExperience | W |
| GET `/api/interview-experiences/college/:id/resume` | User, approved same-college; optional `download=1` | `getCollegeResume` → `getResumeAccessService`; 302 | Configured API URL → ViewExperience link | F |
| GET `/api/interview-experiences/:id` | User, owner | `getSingleInterviewExperience` → `getSingleInterviewExperienceService` | `getMySingleExperience` → ViewExperience, UpdateExperience | W |
| GET `/api/interview-experiences/:id/resume` | User, owner; optional `download=1` | `getOwnerResume` → `getResumeAccessService`; 302 | Configured API URL → ViewExperience link | F |
| POST `/api/interview-experiences` | User; experience fields and optional PDF | `createInterviewExperience` → `createInterviewExperienceService` | `postInterviewExperience` → PostExperience | W |
| PATCH `/api/interview-experiences/:id` | User, owner; editable fields, optional PDF/remove flag | `updateInterviewExperience` → `updateInterviewExperienceService` | `updateInterviewExperience` → UpdateExperience | W |
| DELETE `/api/interview-experiences/:id` | User, owner | `deleteInterviewExperience` → `deleteInterviewExperienceService` | `deleteInterviewExperience` → ViewExperience, UpdateExperience | W |

## Administration

All admin routes require both an active authenticated user and ADMIN role. Moderation lists return `data.experiences` and `data.pagination`; the user list returns `data.users` and `data.pagination`.

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| GET `/api/admin/interviews/pending` | Admin; `limit`, `cursor` | `getPendingExperiences` → `getPendingExperiencesService` | `getPendingExperiences` → Dashboard | W |
| GET `/api/admin/interviews/approved` | Admin; `limit`, `cursor` | `getApprovedExperiences` → `getApprovedExperiencesService` | `getApprovedExperiences` → Dashboard | W |
| GET `/api/admin/interviews/rejected` | Admin; `limit`, `cursor` | `getRejectedExperiences` → `getRejectedExperiencesService` | `getRejectedExperiences` → Dashboard | W |
| GET `/api/admin/interviews/pending/:id` | Admin; interview UUID | `getSinglePendingExperience` → `getSinglePendingExperienceService` | `getSinglePendingExperience` → Dashboard | W |
| GET `/api/admin/interviews/pending/:id/resume` | Admin; interview UUID, optional `download=1` | `getAdminPendingResume` → `getResumeAccessService`; 302 | Configured API URL → Dashboard link | F |
| PATCH `/api/admin/interviews/:id/approve` | Admin; interview UUID | `approveExperience` → `approveExperienceService` | `approveExperience` → Dashboard | W |
| PATCH `/api/admin/interviews/:id/reject` | Admin; interview UUID, valid `reason` | `rejectExperience` → `rejectExperienceService` | `rejectExperience` → Dashboard | W |
| GET `/api/admin/users` | Admin; optional `limit` 1–50, opaque `cursor` | `getAllUsers` → `getAllUsersService`; private fields excluded | None; established API without current admin page consumer | W API, unused UI |

## Friendships

All friendship routes require an active user. UUID inputs are checked at the route; services enforce ownership, same-college, pair and blocking rules. List responses are in `data`; action responses have `data: null`.

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| POST `/api/friends/request` | User; `receiverId` | `sendFriendRequest` → `sendFriendRequestService` | `sendFriendRequest` → FindPeople, UserPage | W |
| GET `/api/friends/requests/incoming` | User | `getPendingFriendRequests` → `getPendingFriendRequestsService` | `getPendingFriendRequests` → RequestsModal | W |
| GET `/api/friends/requests/sent` | User | `getSentFriendRequests` → `getSentFriendRequestsService` | `getSentFriendRequests` → ManageAccount | W |
| POST `/api/friends/unfriend` | User; `targetUserId` | `unfriend` → `unfriendService` | `unfriend` → UserPage, FriendProfile | W |
| PATCH `/api/friends/request/:id/accept` | User, recipient; friendship UUID | `acceptFriendRequest` → `acceptFriendRequestService` | `acceptFriendRequest` → RequestsModal, UserPage | W |
| PATCH `/api/friends/request/:id/reject` | User, recipient; friendship UUID | `rejectFriendRequest` → `rejectFriendRequestService` | `rejectFriendRequest` → RequestsModal, UserPage | W |
| DELETE `/api/friends/request/:id/cancel` | User, sender; friendship UUID | `cancelSentFriendRequest` → `cancelSentFriendRequestService` | `cancelSentFriendRequest` → UserPage, ManageAccount | W |
| GET `/api/friends` | User | `getFriendsList` → `getFriendsListService` | `getMyFriends` → Me, MyFriends, Inbox, FriendsModal | F |
| POST `/api/friends/block` | User; `targetUserId` | `blockUser` → `blockUserService` | `blockUser` → UserPage, FriendProfile | W |
| POST `/api/friends/unblock` | User; `targetUserId` | `unblockUser` → `unblockUserService` | `unblockUser` → UserPage, ManageAccount | W |
| GET `/api/friends/blocked` | User | `getBlockedUsers` → `getBlockedUsersService` | `getBlockedUser` → ManageAccount | W |
| GET `/api/friends/status/:id` | User; target UUID | `getFriendshipStatus` → `getFriendshipStatusService` | `getFriendshipStatus` → PeopleCard | W |
| GET `/api/friends/:id` | User; target UUID, `data: null` without an accepted friendship | `getFriend` → `getFriendService` | `getFriend` → FriendProfile | F |

## Conversations, messages and socket events

All chat REST routes require an active user. Services enforce accepted friendship and conversation membership. `GET .../messages` takes positive `page` and `limit` and returns `data.messages` plus `data.pagination`. Socket authentication uses the same access cookie and checks active user, expiry and authorization on each action.

| Method and full path | Access; input | Controller → service | Frontend endpoint → consumer | Status |
| --- | --- | --- | --- | --- |
| GET `/api/chat/conversations` | User | `listConversations` → `getUserConversationsService` | `getConversations` → UserNavbar, Inbox | W |
| POST `/api/chat/conversations` | User; `targetUserId` | `createConversation` → `getOrCreateConversationService`, `getConversationService` | `openConversation` → useOpenChat, Inbox | W |
| GET `/api/chat/conversations/:id` | User; conversation UUID | `getConversation` → `getConversationService` | `getConversation` → Inbox | W |
| GET `/api/chat/conversations/:id/messages` | User; conversation UUID, `page`, `limit` | `getMessages` → `getMessagesService` | `getMessages` → Inbox | W |
| POST `/api/chat/conversations/:id/messages` | User; conversation UUID, `content`, optional `clientMessageId` for retry deduplication | `sendMessage` → `sendMessageWithResultService`, then event publication | None; REST persistence alternative to socket send | W API, unused UI |

| Socket event | Input and authorization | Persistence/delivery | Frontend consumer |
| --- | --- | --- | --- |
| `message:send` | Conversation UUID, client message UUID, content; active accepted friends | `sendMessageWithResultService`, deduplicated by client ID; `message:new` to authorized members | Inbox sends; Inbox and ChatConnectionManager receive |
| `message:delivered` | Message UUID; active recipient | `markDeliveredService`; `message:status` | ChatConnectionManager sends; Inbox receives |
| `message:seen` | Conversation and observed message UUID; active member | `markSeenService`; `conversation:seen` | Inbox sends and receives |
| `relationship:changed` | Server event after block, unblock or unfriend | No new message; invalidates chat views | ChatConnectionManager |
| `session:expired` | Server event at access-cookie expiry | Socket disconnect; shared REST session check/refresh before reconnect | ChatConnectionManager |

## Gap register and cache review

| ID | Priority | Finding and classification | Resolution or disposition |
| --- | --- | --- | --- |
| API-01-01 | P1 | Mounted `/auth/change-password` used an undefined validation schema, producing 500; its service retained the refresh token and controller retained cookies. Incorrect validation and session behavior. | Reused existing password schema, rejected same password, invalidated refresh token, cleared cookies; isolated HTTP check passed. |
| API-01-02 | P1 | ChatConnectionManager called refresh with separate `fetch`, outside the mutex and failed-refresh state in `baseApi`. Incorrect shared authentication behavior. | Reconnect uses forced `getMe` through RTK Query; focused test covers one refresh and reconnection. |
| API-01-03 | P1 | Owner, college and admin resume links hard-coded `localhost:5000`, bypassing configured REST origin. Broken frontend consumer. | Links derive from `apiBaseUrl`; authorization remains on backend routes. |
| API-01-04 | P1 | Interview and moderation pages could reuse recently cached results after a change in another browser. Cache freshness gap. | Refetch on page entry for owner experiences, college feed/detail and moderation lists/detail; no polling or new events. Same-client mutations retain tag invalidation. |
| API-01-09 | P1 | Friend list/detail queries selected email even though their UI consumers use display fields only. Unnecessary private-data exposure. | Removed email from both associated-user projections; accepted-friend authorization remains. |
| API-01-05 | P2 | Public signup, verification, resend and recovery requests were not all explicitly excluded from refresh handling. | Added explicit exclusions; focused test confirms verification/recovery errors cause no refresh. |
| API-01-06 | P2 | Two recovery route families and two password-change routes remain mounted; an older Axios client has no active imports. Unused legacy implementations. | Retained to preserve contracts. No new frontend feature or client introduced. |
| API-01-07 | P2 | Admin moderation cursors use creation time without an ID tie breaker, so equal-time rows could be skipped across pages. | Documented for a separate pagination correction with a focused test and cursor compatibility review. |
| API-01-08 | P3 | Admin user listing has no current page consumer. | Established API remains available; any admin page belongs to FRONT-01/product review. |

`baseApi` includes cookies, serializes concurrent refresh through a mutex, and clears authentication plus private RTK Query cache on failed refresh. Explicit logout and successful account-ending mutations also clear client state; the auth-state change disconnects the chat socket. Login resets the failed-refresh flag. Interview mutations invalidate owner, college, moderation and statistics tags as applicable. Friendship mutations invalidate relationship lists and chat caches. Chat events invalidate conversation and message views, while Inbox merges delivered events with persisted history. Invalidations update the **current client**; refetch on entry checks for changes made elsewhere. There is no global polling.

The separate Axios instance in `frontend/src/api/axios.js` has no production imports. It was inspected and retained. No schema, migration, import or normal database write was required by API-01.
