import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Mutex } from "async-mutex";

const mutex = new Mutex();
let refreshFailed = false;
let refreshGeneration = 0;
export const resetRefreshFailure = () => { refreshFailed = false; };

const clearSession = (api) => {
  api.dispatch({ type: 'auth/logout' });
  api.dispatch(baseApi.util.resetApiState());
};

export const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const rawBaseQuery = fetchBaseQuery({
  baseUrl: apiBaseUrl,
  credentials: "include",
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  const url = typeof args === 'string' ? args : args.url;
  const isSessionEndpoint = ['/auth/signup', '/auth/login', '/auth/logout', '/auth/refresh',
    '/auth/forgot-password', '/auth/reset-password', '/auth/verify-email',
    '/auth/resend-email'].includes(url) || url.startsWith('/password-reset/');
  await mutex.waitForUnlock();
  const generationAtStart = refreshGeneration;
  let result = await rawBaseQuery(args, api, extraOptions);

  if (!isSessionEndpoint && result?.error?.status === 401 &&
      ['TOKEN_EXPIRED', 'NO_ACCESS_TOKEN'].includes(result?.error?.data?.errorCode)) {
    if (refreshGeneration !== generationAtStart) {
      result = await rawBaseQuery(args, api, extraOptions);
    } else if (refreshFailed) {
      clearSession(api);
    } else if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await rawBaseQuery(
          { url: '/auth/refresh', method: 'POST' }, api, extraOptions,
        );
        if (!refreshResult.error) {
          refreshGeneration++;
          result = await rawBaseQuery(args, api, extraOptions);
        } else {
          refreshFailed = true;
          clearSession(api);
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      if (!refreshFailed) result = await rawBaseQuery(args, api, extraOptions);
    }
  }
  if (!isSessionEndpoint && result?.error?.status === 401 &&
      result?.error?.data?.errorCode === 'INVALID_TOKEN') clearSession(api);
  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["User", "UserStats", "Posts", "CollegeExperiences", "MyExperiences",
    "MyFriends", "Friend", "FriendshipStatus", "SentRequests", "PendingRequests", "BlockList",
    "MySingleExperience", "CollegePeoples", "CollegeUser", "AdminInterviews",
    "ChatConversations", "ChatMessages"],
  endpoints: () => ({}),
});
