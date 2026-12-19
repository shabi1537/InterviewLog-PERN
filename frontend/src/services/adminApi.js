import { baseApi } from "./baseApi";

const adminApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        getPendingExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/pending',
                method: 'GET',
                params: cursor ? { limit, cursor } : { limit },
            })
        }),
        getSinglePendingExperience: builder.query({
            query: (id) => ({
                url:`/admin/interviews/pending/${id}`,
                method: 'GET'
            })
        }),
        getApprovedExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/approved',
                method: 'GET',
                params: cursor ? { limit, cursor } : { limit },
            })
        }),
        getRejectedExperiences: builder.query({
            query: ({limit=10, cursor}) => ({
                url: '/admin/interviews/rejected',
                method:'GET',
                params: cursor ? { limit, cursor } : { limit },
            })
        })
        ,
        approveExperience: builder.query({
            query: (id) => ({
                url:`/admin/interviews/${id}/approve`,
                method: 'PATCH',
            })
        }),
        rejectExperience: builder.query({
            query: (id) => ({
                url: `/admin/interviews/${id}/reject`,
                method: 'PATCH',
            })
        }),
    
        
    })
})

export const {
    useGetPendingExperiencesQuery,
    useGetApprovedExperiencesQuery,
    useGetRejectedExperiencesQuery,
    useLazyGetSinglePendingExperienceQuery,
} = adminApi