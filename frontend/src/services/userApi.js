import { setUser, logout } from "../features/auth/authSlice";
import { baseApi } from "./baseApi";

const endSessionAfterSuccess = async (arg, { dispatch, queryFulfilled }) => {
    try {
        await queryFulfilled
        dispatch(logout())
        dispatch(baseApi.util.resetApiState())
    } catch {
        // Keep the current session when the mutation fails.
    }
}

export const userApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        //get user profile
        getProfile: builder.query({
            query: () => ({
                url: '/user/me',
                method: 'GET',
            }),

            async onQueryStarted(arg, {dispatch, queryFulfilled}){

                try {
                    const {data: response} = await queryFulfilled
                    dispatch(setUser(response.data))
                } catch {
                    // RTK Query exposes the request error to the caller.
                }
            },
            providesTags: ['User']

        }),

        //get user stats
        getMyStats: builder.query({
            query: () => ({
                url: '/user/me/stats',
                method: 'GET'
            }),
            providesTags: ['UserStats']

        }),

        //update user profile
        updateUser: builder.mutation({
            query: (data) => ({
                url: '/user/me',
                method: 'PATCH',
                body: data,
            }),
            invalidatesTags: ['User']
        }),

        //change user password
        changePassword: builder.mutation({
            query: (data) => ({
                url: '/user/me/change-password',
                method: 'PATCH',
                body: data,
            }),
            onQueryStarted: endSessionAfterSuccess,
        }),

        //deactivate account

        deactivateAccount: builder.mutation({
            query: (password) => ({
                url: '/user/me/deactivate',
                method: 'PATCH',
                body: { password },
            }),
            onQueryStarted: endSessionAfterSuccess,
        }),

        //deleting user account
        deleteAccount: builder.mutation({
            query: (password) => ({
                url: '/user/me/delete',
                method: 'DELETE',
                body: {password},
            }),
            onQueryStarted: endSessionAfterSuccess,
        })
    })
})

export const {
    useGetProfileQuery,
    useGetMyStatsQuery,
    useUpdateUserMutation,
    useChangePasswordMutation,
    useDeactivateAccountMutation,
    useDeleteAccountMutation,
} = userApi
