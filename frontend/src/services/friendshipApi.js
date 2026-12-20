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
            providesTags: (result, error, id) => [{ type: 'Friend', id }]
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
            invalidatesTags : ['CollegeUser', 'CollegePeoples', 'SentRequests', 'PendingRequests', 'FriendshipStatus']

        }),

        unfriend: builder.mutation({
            query: (targetUserId) => ({
                url: '/friends/unfriend',
                method: 'POST',
                body: {targetUserId}
            }),
            invalidatesTags: ['MyFriends', 'Friend', 'CollegeUser', 'CollegePeoples', 'FriendshipStatus', 'ChatConversations', 'ChatMessages'],
        }),

        acceptFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/accept`,
                method: 'PATCH'
            }),
            invalidatesTags:['MyFriends', 'PendingRequests', 'SentRequests', 'CollegeUser', 'CollegePeoples', 'FriendshipStatus']
        }),

        rejectFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/reject`,
                method: 'PATCH'
            }),
            invalidatesTags: ['PendingRequests', 'SentRequests', 'CollegeUser', 'FriendshipStatus']
        }),

        cancelSentFriendRequest: builder.mutation({
            query: (id) => ({
                url: `/friends/request/${id}/cancel`,
                method: 'DELETE'
            }),
            invalidatesTags : ['CollegeUser', 'SentRequests', 'PendingRequests', 'FriendshipStatus']
        }),

        blockUser: builder.mutation({
            query: (targetUserId) => ({
                url: `/friends/block`,
                method: 'POST',
                body: {targetUserId},
            }),
            invalidatesTags: ['MyFriends', 'Friend', 'BlockList', 'SentRequests', 'PendingRequests','CollegeUser', 'CollegePeoples', 'FriendshipStatus', 'ChatConversations', 'ChatMessages']
        }),

        unblockUser: builder.mutation({
            query: (targetUserId) => ({
                url: `/friends/unblock`,
                method: 'POST',
                body: {targetUserId},
            }),
            invalidatesTags: ['BlockList','CollegeUser', 'CollegePeoples', 'FriendshipStatus']
        }),

        getFriendshipStatus: builder.query({
            query: (id) => ({ url: `/friends/status/${id}`, method: 'GET' }),
            providesTags: (result, error, id) => [{ type: 'FriendshipStatus', id }],
        }),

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
