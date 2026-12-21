import { baseApi } from "./baseApi";

const adminApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        getPendingExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/pending',
                method: 'GET',
                params: cursor ? { limit, cursor } : { limit },
            }),
            providesTags: [{ type: 'AdminInterviews', id: 'PENDING' }],
        }),
        getSinglePendingExperience: builder.query({
            query: (id) => ({
                url:`/admin/interviews/pending/${id}`,
                method: 'GET'
            }),
            providesTags: (result, error, id) => [{ type: 'AdminInterviews', id }],
        }),
        getApprovedExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/approved',
                method: 'GET',
                params: cursor ? { limit, cursor } : { limit },
            }),
            providesTags: [{ type: 'AdminInterviews', id: 'APPROVED' }],
        }),
        getRejectedExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/rejected',
                method:'GET',
                params: cursor ? { limit, cursor } : { limit },
            }),
            providesTags: [{ type: 'AdminInterviews', id: 'REJECTED' }],
        })
        ,
        approveExperience: builder.mutation({
            query: (id) => ({
                url:`/admin/interviews/${id}/approve`,
                method: 'PATCH',
            }),
            invalidatesTags: (result, error, id) => error ? [] : [
                'UserStats',
                { type: 'AdminInterviews', id: 'PENDING' },
                { type: 'AdminInterviews', id: 'APPROVED' },
                { type: 'AdminInterviews', id },
                { type: 'CollegeExperiences', id: 'LIST' },
                { type: 'CollegeExperiences', id },
                { type: 'MyExperiences', id: 'LIST' },
                { type: 'MyExperiences', id },
            ],
        }),
        rejectExperience: builder.mutation({
            query: ({ id, reason }) => ({
                url: `/admin/interviews/${id}/reject`,
                method: 'PATCH',
                body: { reason },
            }),
            invalidatesTags: (result, error, { id }) => error ? [] : [
                'UserStats',
                { type: 'AdminInterviews', id: 'PENDING' },
                { type: 'AdminInterviews', id: 'REJECTED' },
                { type: 'AdminInterviews', id },
                { type: 'MyExperiences', id: 'LIST' },
                { type: 'MyExperiences', id },
            ],
        }),
    
        
    })
})

export const {
    useGetPendingExperiencesQuery,
    useGetApprovedExperiencesQuery,
    useGetRejectedExperiencesQuery,
    useLazyGetSinglePendingExperienceQuery,
    useGetSinglePendingExperienceQuery,
    useApproveExperienceMutation,
    useRejectExperienceMutation,
} = adminApi
