import { baseApi } from "./baseApi";

const collegeUsersApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        getCollegePeoples: builder.query({
            query: () => ({
                url:'/college-people',
                method: 'GET'
            }),
            providesTags: ['CollegePeoples']
        }),

        getSingleCollegePeople: builder.query({
            query: (id) => ({
                url: `/college-people/${id}`,
                method: 'GET',
            }),
            providesTags: ['CollegeUser']
        })
    })
})

export const {
    useGetCollegePeoplesQuery,
    useGetSingleCollegePeopleQuery,
} = collegeUsersApi