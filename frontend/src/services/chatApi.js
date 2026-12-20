import { baseApi } from './baseApi';

const chatApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getConversations: builder.query({
      query: () => '/chat/conversations',
      providesTags: ['ChatConversations'],
    }),
    getConversation: builder.query({
      query: id => `/chat/conversations/${id}`,
      providesTags: (result, error, id) => [{ type: 'ChatConversations', id }],
    }),
    getMessages: builder.query({
      query: ({ id, page = 1, limit = 20 }) => `/chat/conversations/${id}/messages?page=${page}&limit=${limit}`,
      providesTags: (result, error, arg) => [{ type: 'ChatMessages', id: arg.id }],
    }),
    openConversation: builder.mutation({
      query: targetUserId => ({ url: '/chat/conversations', method: 'POST', body: { targetUserId } }),
      invalidatesTags: ['ChatConversations'],
    }),
  }),
});

export const { useGetConversationsQuery, useGetConversationQuery,
  useLazyGetMessagesQuery, useOpenConversationMutation } = chatApi;
