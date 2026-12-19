import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { Mutex } from "async-mutex";


const mutex = new Mutex(); // Mutex-> Ensures only ONE refresh request happens at a time

/*
  Base fetch query
 - Sends cookies automatically
 - Uses backend URL
 */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: "http://localhost:5000/api",
  credentials: "include", //  send access + refresh cookies
}); 


//  3- Base query with auto refresh logic

const baseQueryWithReauth = async (args, api, extraOptions) => {
  // Wait if a refresh is already happening
  await mutex.waitForUnlock();

  // Make the original request
  let result = await rawBaseQuery(args, api, extraOptions);
  console.log('In baseQueryWithReauth : ', result)

  // If access token expired
  if (result?.error?.status === 401 && (result?.error?.data?.errorCode === 'TokenExpiredError' || result?.error?.data?.errorCode === 'NO_ACCESS_TOKEN')) {
    // If no refresh in progress → start one
    console.log('Inside refresh token block')
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();

      try {
        // Call refresh endpoint
        const refreshResult = await rawBaseQuery(
          { url: "/auth/refresh", method: "POST" },
          api,
          extraOptions
        );

        // If refresh succeeded → retry original request
        if (refreshResult?.data) {
          result = await rawBaseQuery(args, api, extraOptions);
        } else {
          // Refresh failed → logout
          api.dispatch({ type: "auth/logout" });
        }
      } finally {
        // Release mutex so queued requests continue
        release();
      }
    } else {
      // If refresh already in progress → wait and retry
      await mutex.waitForUnlock();
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

/* 4- Create RTK Query API */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["User", "Posts", "CollegeExperiences", "MyExperiences",
     "MyFriends", "Friend", 
    "SentRequests", "PendingRequests", "BlockList",
    "MySingleExperience", "CollegePeoples", "CollegeUser"
  ],
  endpoints: () => ({}), // endpoints injected later
});


