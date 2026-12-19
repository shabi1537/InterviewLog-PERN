import { MyFriends } from "../pages/User/Friends/AllFriends/MyFriends";
import { baseApi } from "./baseApi";

const friendshipApi = baseApi.injectEndpoints({

    endpoints: (builder) => ({

        getMyFriends: builder.query({
            query: () => ({
                url: '/friends',
                method: 'GET'
            }),
            providesTags: ['MyFriends'],
        }),

        getFriend: builder.query({
            query: (id) => ({
                url: `/friends/${id}`,
                method: 'GET'
            }),
            providesTags: ['Friend']
        }),

        getSentFriendRequests: builder.query({
            query: () => ({
                url: '/friends/requests/sent',
                method: 'GET',
            }),
            providesTags: ['SentRequests']
        }),

        getPendingFriendRequests: builder.query({
            query: () => ({
                url: '/friends/requests/incoming',
                method: 'GET',
            }),
            providesTags: ['PendingRequests']
        }),

        getBlockedUser: builder.query({
            query: () => ({
                url: '/friends/blocked',
                method: 'GET',
            }),
            providesTags: ['BlockList']
        }),

        sendFriendRequest: builder.mutation({
            query: (receiverId) => ({
                url: '/friends/request',
                method: 'POST',
                body: {receiverId},
            }),
            invalidatesTags : ['CollegeUser', 'CollegePeoples', 'PendingRequests']

        }),

        unfriend: builder.mutation({
            query: (targetUserId) => ({
                url: '/friends/unfriend',
                method: 'POST',
                body: {targetUserId}
            }),
            invalidatesTags: ['MyFriends', 'CollegeUser'],
        }),

        acceptFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/accept`,
                method: 'PATCH'
            }),
            invalidatesTags:['MyFriends', 'PendingRequests', 'CollegeUser', 'CollegePeoples']
        }),

        rejectFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/reject`,
                method: 'PATCH'
            }),
            invalidatesTags: ['PendingRequests', 'CollegeUser']
        }),

        cancelSentFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/cancel`,
                method: 'DELETE'
            }),
            invalidatesTags : ['CollegeUser']
        }),

        blockUser: builder.mutation({
            query: (targetUserId) => ({
                url: `/friends/block`,
                method: 'POST',
                body: {targetUserId},
            }),
            invalidatesTags: ['MyFriends', 'BlockList', 'SentRequests', 'PendingRequests','CollegeUser']
        }),

        unblockUser: builder.mutation({
            query: (targetUserId) => ({
                url: `/friends/unblock`,
                method: 'POST',
                body: {targetUserId},
            }),
            invalidatesTags: ['BlockList','CollegeUser']
        }),

        // getFriendshipStatus: builder.query({
        //     query: (id) => ({
        //         url: `/friends/status/${id}`,
        //         method: 'GET'
        //     })
        // })

    })
})


export const {
    useGetMyFriendsQuery,
    useGetFriendQuery,
    useLazyGetSentFriendRequestsQuery,
    useLazyGetBlockedUserQuery,
    useGetPendingFriendRequestsQuery,
    useGetFriendshipStatusQuery,

    useSendFriendRequestMutation,
    useUnfriendMutation,
    useAcceptFriendRequestMutation,
    useRejectFriendRequestMutation,
    useCancelSentFriendRequestMutation,
    useBlockUserMutation,
    useUnblockUserMutation
} = friendshipApi