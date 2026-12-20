import { baseApi, resetRefreshFailure } from "./baseApi";
import { setUser, logout } from "../features/auth/authSlice";

export const authApi = baseApi.injectEndpoints({

  endpoints: (builder) => ({

    // SIGNUP
    signup: builder.mutation({
      query: (data) => ({
        url: "/auth/signup",
        method: "POST",
        body: data,
      })
    }),
    resendEmail: builder.mutation({
      query: (email) => ({ url: "/auth/resend-email", method: "POST", body: { email } }),
    }),

    // LOGIN
    login: builder.mutation({

      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),

      async onQueryStarted(arg, { dispatch, queryFulfilled }) {

        try {
          const { data: response } = await queryFulfilled
          resetRefreshFailure()
          dispatch(setUser(response.data))
        } catch {
          // RTK Query exposes the request error to the caller.
        }
      },
    }),

    // GetMe
    getMe: builder.query({
      query: () => ({
        url: '/auth/me',
        method: 'GET'
      }),
    }),

    // LOGOUT
    logout: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),

      async onQueryStarted(arg, { dispatch, queryFulfilled }) {

        try {
          await queryFulfilled
          dispatch(logout())
          dispatch(baseApi.util.resetApiState())
        } catch {
          // RTK Query exposes the request error to the caller.
        }
      },
    }),

    // FORGOT PASSWORD
    forgotPassword: builder.mutation({
      query: (data) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body: data,
      }),
    }),

    // RESET PASSWORD
    resetPassword: builder.mutation({
      query: ({ token, newPassword, confirmPassword }) => ({
        url: "/auth/reset-password",
        method: "POST",
        params: { token },
        body: { newPassword, confirmPassword },
      }),
    }),

    verifyResetToken: builder.query({
      query: (token) => ({
        url: `/password-reset/verify/${encodeURIComponent(token)}`,
        method: 'GET',
      }),
    }),

    // VERIFY EMAIL
    verifyEmail: builder.query({
      query: (token) => ({
        url: `/auth/verify-email`,
        method: "GET",
        params: { token }, // Proper query parameter
      }),
    }),

  }),
});

export const {
  useSignupMutation,
  useResendEmailMutation,
  useLoginMutation,
  useGetMeQuery,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyResetTokenQuery,
  useVerifyEmailQuery,
} = authApi;





// Great question 👍
// You’re asking about **what this RTK Query code actually is**, **why it’s written this way**, and **what each word means**—in simple terms. Let’s go step by step, no magic, no buzzwords.

// ---

// # 1️⃣ Big Picture (What this file does)

// This file defines **all authentication-related API calls** (signup, login, verify email, etc.) in **one central place** using **RTK Query**.

// RTK Query:

// * Sends HTTP requests (GET, POST, etc.)
// * Automatically manages:

//   * loading state
//   * success data
//   * error state
//   * caching
// * Generates **React hooks** for you like:

//   ```js
//   useLoginMutation()
//   useVerifyEmailQuery()
//   ```

// So instead of writing `fetch()` or `axios` everywhere, you define APIs **once** and reuse them safely.

// ---

// # 2️⃣ `baseApi.injectEndpoints(...)`

// ```js
// export const authApi = baseApi.injectEndpoints({
//   endpoints: (builder) => ({
//     ...
//   }),
// });
// ```

// ### What is `baseApi`?

// From your `baseApi.js`:

// ```js
// export const baseApi = createApi({
//   baseQuery: baseQueryWithReauth,
//   endpoints: () => ({}),
// });
// ```

// * `baseApi` is the **core API engine**
// * It knows:

//   * base URL
//   * cookies
//   * refresh token logic
// * But it has **no endpoints yet**

// ### `injectEndpoints`

// Think of it like:

// > “Hey baseApi, here are some new API routes. Please add them.”

// So `authApi` becomes:

// * `baseApi` + auth-related endpoints

// ---

// # 3️⃣ What is `builder`?

// ```js
// endpoints: (builder) => ({
// ```

// ### `builder` is an **object provided by RTK Query**

// It contains helper methods to **define endpoints**, mainly:

// * `builder.query()` → for GET requests
// * `builder.mutation()` → for POST/PUT/DELETE requests

// You **don’t create** `builder`.
// RTK Query passes it to you automatically.

// 👉 Think of `builder` as a **factory** that builds API endpoints.

// ---

// # 4️⃣ `query` vs `mutation` (VERY IMPORTANT)

// This is the most important concept.

// ## 🔹 `builder.query()`

// Used when:

// * You are **reading data**
// * No server state is changed

// Examples:

// * Get user profile
// * Verify email (sometimes)
// * Fetch posts

// ```js
// builder.query({
//   query: () => ({ ... })
// })
// ```

// RTK Query:

// * Caches the response
// * Auto-refetches when needed

// ---

// ## 🔹 `builder.mutation()`

// Used when:

// * You are **changing server data**

// Examples:

// * Login
// * Signup
// * Logout
// * Reset password

// ```js
// builder.mutation({
//   query: () => ({ ... })
// })
// ```

// RTK Query:

// * Does NOT cache
// * Executes only when you manually call it

// 👉 Rule of thumb:

// | Action      | Use        |
// | ----------- | ---------- |
// | GET data    | `query`    |
// | Change data | `mutation` |

// ---

// # 5️⃣ Is `mutation` or `query` a function or object?

// ### This part:

// ```js
// verifyEmail: builder.query({ ... })
// ```

// * `builder.query()` **is a function**
// * It RETURNS an **endpoint definition object**
// * RTK Query reads this object and:

//   * registers the endpoint
//   * creates React hooks

// So:

// * `builder.query` → function
// * `{ query: (...) => ({...}) }` → configuration object

// ---

// # 6️⃣ The `query` property inside

// Example:

// ```js
// verifyEmail: builder.query({
//   query: (token) => ({
//     url: "/auth/verify-email",
//     method: "GET",
//     params: { token },
//   }),
// }),
// ```

// This inner `query` is ALSO a function

// Yes, confusing name 😅

// ```js
// query: (token) => ({ ... })
// ```

// What it does:

// * Receives arguments from your hook
// * Returns request details

// Example call:

// ```js
// useVerifyEmailQuery("abc123");
// ```

// RTK Query internally does:

// ```js
// query("abc123")
// ```

// Which becomes:

// ```js
// {
//   url: "/auth/verify-email",
//   method: "GET",
//   params: { token: "abc123" }
// }
// ```

// ---

// # 7️⃣ Meaning of each HTTP field

// ```js
// {
//   url: "/auth/verify-email",
//   method: "GET",
//   params: { token },
// }
// ```

// ### `url`

// * Appended to base URL:

// ```text
// http://localhost:5000/api/auth/verify-email
// ```

// ### `method`

// * HTTP method (GET, POST, etc.)

// ### `params`

// * Converted automatically into query string:

// ```text
// ?token=abc123
// ```

// Equivalent to:

// ```js
// /auth/verify-email?token=abc123
// ```

// ---

// # 8️⃣ Generated Hooks (Magic but safe)

// At the bottom:

// ```js
// export const {
//   useSignupMutation,
//   useLoginMutation,
//   useVerifyEmailQuery,
// } = authApi;
// ```

// RTK Query **auto-generates** these hooks:

// | Endpoint    | Hook                         |
// | ----------- | ---------------------------- |
// | signup      | `useSignupMutation()`        |
// | login       | `useLoginMutation()`         |
// | verifyEmail | `useVerifyEmailQuery(token)` |

// So instead of writing:

// ```js
// fetch(...)
// ```

// You just write:

// ```js
// const { data, error, isLoading } = useVerifyEmailQuery(token);
// ```

// ---

// # 9️⃣ Why this pattern is used (real reason)

// Without RTK Query:

// * Repeated `useEffect`
// * Manual loading/error handling
// * Duplicate API logic
// * No caching

// With RTK Query:

// * One source of truth
// * Auto loading/error
// * Cleaner components
// * Built-in caching & refetch
// * Token refresh handled once (your `baseApi`)

// ---

// # 🔚 Final mental model (remember this)

// > **RTK Query is a request manager.
// > `builder` defines endpoints.
// > `query` reads data.
// > `mutation` changes data.
// > Hooks are auto-generated for React.**

// If you want next, I can:

// * Explain **how RTK Query calls your backend step-by-step**
// * Explain **why email verification should be mutation**
// * Draw a **flow diagram** (frontend → backend → UI state)

// Just tell me 👍


// Excellent question 👍
// This is the **core of RTK Query**, and once you understand this, everything will feel *logical* instead of “magic”.

// I’ll explain **`useXXXQuery` and `useXXXMutation`** very clearly, with:

// * syntax
// * arguments
// * return values
// * mental model
// * real examples

// No skipping steps.

// ---

// # 1️⃣ `useXXXQuery` — READ data

// ### When to use

// * GET requests
// * Fetching data
// * Auto-run on component mount

// ---

// ## 🔹 Basic syntax

// ```js
// const {
//   data,
//   error,
//   isLoading,
//   isFetching,
//   isSuccess,
//   isError,
//   refetch,
// } = useXXXQuery(arg, options);
// ```

// ---

// ## 🔹 Arguments it expects

// ### 1️⃣ **`arg` (optional but important)**

// This value is passed to the endpoint’s `query` function.

// Example endpoint:

// ```js
// verifyEmail: builder.query({
//   query: (token) => ({
//     url: "/auth/verify-email",
//     params: { token },
//   }),
// }),
// ```

// Hook usage:

// ```js
// useVerifyEmailQuery("abc123");
// ```

// Internally RTK Query does:

// ```js
// query("abc123");
// ```

// 👉 If your endpoint’s `query`:

// * takes **no arguments** → call `useXXXQuery()`
// * takes **one argument** → call `useXXXQuery(arg)`
// * takes **multiple values** → pass an object

// Example:

// ```js
// useGetUserQuery({ id: 1, role: "admin" });
// ```

// ---

// ### 2️⃣ **`options` (optional)**

// ```js
// useVerifyEmailQuery(token, {
//   skip: !token,
//   refetchOnMountOrArgChange: true,
// });
// ```

// Common options:

// | Option                      | Meaning                 |
// | --------------------------- | ----------------------- |
// | `skip`                      | Don’t run the request   |
// | `refetchOnMountOrArgChange` | Re-run if arg changes   |
// | `pollingInterval`           | Auto refetch every X ms |

// ---

// ## 🔹 What `useXXXQuery` returns

// ### 1️⃣ `data`

// * API response
// * `undefined` until request succeeds

// ```js
// data?.message
// ```

// ---

// ### 2️⃣ `error`

// * Error object if request fails
// * Contains status & backend message

// ```js
// error?.status
// error?.data?.message
// ```

// ---

// ### 3️⃣ `isLoading`

// * `true` only on **first request**

// ---

// ### 4️⃣ `isFetching`

// * `true` on **every refetch**

// ---

// ### 5️⃣ `isSuccess`

// * `true` when data is successfully loaded

// ---

// ### 6️⃣ `isError`

// * `true` if request failed

// ---

// ### 7️⃣ `refetch()`

// Manually re-run the query:

// ```js
// <button onClick={refetch}>Retry</button>
// ```

// ---

// ## 🔹 `useXXXQuery` lifecycle (important)

// 1. Component mounts
// 2. Hook auto-runs
// 3. `isLoading = true`
// 4. Request sent
// 5. Success → `data`
// 6. Failure → `error`
// 7. Cached for future use

// ---

// # 2️⃣ `useXXXMutation` — CHANGE data

// ### When to use

// * POST
// * PUT
// * PATCH
// * DELETE
// * Any server-side change

// ---

// ## 🔹 Basic syntax

// ```js
// const [
//   triggerFunction,
//   {
//     data,
//     error,
//     isLoading,
//     isSuccess,
//     isError,
//   },
// ] = useXXXMutation();
// ```

// ---

// ## 🔹 Arguments it expects

// ### 1️⃣ No argument when calling the hook

// ```js
// const [login] = useLoginMutation();
// ```

// ### 2️⃣ Argument when calling the trigger function

// Endpoint:

// ```js
// login: builder.mutation({
//   query: (credentials) => ({
//     url: "/auth/login",
//     method: "POST",
//     body: credentials,
//   }),
// }),
// ```

// Usage:

// ```js
// login({ email, password });
// ```

// ---

// ## 🔹 What `useXXXMutation` returns

// ### 1️⃣ Trigger function

// ```js
// login(data)
// ```

// * Starts the API call
// * Returns a promise

// ---

// ### 2️⃣ State object

// Same as query, but **no caching**:

// | Property    | Meaning             |
// | ----------- | ------------------- |
// | `data`      | API response        |
// | `error`     | API error           |
// | `isLoading` | Request in progress |
// | `isSuccess` | Request succeeded   |
// | `isError`   | Request failed      |

// ---

// ## 🔹 Example mutation usage

// ```js
// const [verifyEmail, { data, error, isLoading }] =
//   useVerifyEmailMutation();

// useEffect(() => {
//   if (token) {
//     verifyEmail(token);
//   }
// }, [token]);
// ```

// ---

// # 3️⃣ Key differences (MEMORIZE THIS)

// | Feature          | Query      | Mutation    |
// | ---------------- | ---------- | ----------- |
// | Auto run         | ✅ Yes      | ❌ No        |
// | Cache            | ✅ Yes      | ❌ No        |
// | Trigger manually | ❌          | ✅           |
// | Use case         | Fetch data | Change data |

// ---

// # 4️⃣ Passing multiple arguments (IMPORTANT)

// You can only pass **ONE argument**, so use an object:

// ```js
// useGetPostsQuery({
//   page: 1,
//   limit: 10,
// });
// ```

// Endpoint:

// ```js
// query: ({ page, limit }) => ({
//   url: "/posts",
//   params: { page, limit },
// })
// ```

// ---

// # 5️⃣ Error handling pattern (best practice)

// ```js
// if (isLoading) return <Spinner />;
// if (isError) return <Error msg={error.data.message} />;
// return <Success data={data} />;
// ```

// ---

// # 6️⃣ Mental shortcut (remember this forever)

// > **Query = “Get me data”
// > Mutation = “Change something”
// > Hook args go into `query()`
// > Mutation trigger args go into `query()`**

// ---

// If you want next, I can:

// * Explain `skip`, `refetch`, `unwrap()`
// * Explain caching & invalidation
// * Show real-life login → refresh → retry flow

// Just tell me 👍
