import { setUser } from "../features/auth/authSlice";
import { baseApi } from "./baseApi";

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
            providesTags: ['User']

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
        }),

        //deactivate account

        deactivateAccount: builder.mutation({
            query: () => ({
                url: '/user/me/deactivate',
                method: 'PATCH',
            }),
            invalidatesTags: ['User']
        }),

        //deleting user account
        deleteAccount: builder.mutation({
            query: (password) => ({
                url: '/user/me/delete',
                method: 'DELETE',
                body: {password},
            }),
            invalidatesTags: ['User']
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
