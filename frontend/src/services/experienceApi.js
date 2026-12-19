import { baseApi } from "./baseApi";

const experienceApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({

        /* COLLEGE EXPERIENCES */

        getAllCollegeExperiences: builder.query({
            query: ({ limit=10, cursor }) => ({
                url: '/interview-experiences/college',
                method: 'GET',
                params: cursor ? { limit, cursor } : {limit},
            }),
 
        }),

        getSingleExperienceOfCollege: builder.query({
            query: (id) => ({
                url: `/interview-experiences/college/${id}`,
                method: 'GET',
            }),
            providesTags: (result, error, id) => [
                { type: 'CollegeExperiences', id },
            ],
        }),

        /*  MY EXPERIENCES  */

        getMyExperiences: builder.query({
            query: () => ({
                url: '/interview-experiences',
                method: 'GET',
            }),
            providesTags: (result) =>
                result
                    ? [
                        ...result.data.map(({ id }) => ({
                            type: 'MyExperiences',
                            id,
                        })),
                        { type: 'MyExperiences', id: 'LIST' },
                    ]
                    : [{ type: 'MyExperiences', id: 'LIST' }],
        }),

        getMySingleExperience: builder.query({
            query: (id) => ({
                url: `/interview-experiences/${id}`,
                method: 'GET',
            }),
            providesTags: (result, error, id) => [
                { type: 'MyExperiences', id },
            ],
        }),

        postInterviewExperience: builder.mutation({
            query: (data) => ({
                url: '/interview-experiences',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: [{ type: 'MyExperiences', id: 'LIST' }],
        }),

        updateInterviewExperience: builder.mutation({
            query: ({ id, formData }) => ({
                url: `/interview-experiences/${id}`,
                method: 'PATCH',
                body: formData,
            }),
            invalidatesTags: (result, error, { id }) => [
                { type: 'MyExperiences', id },
            ],
        }),

        deleteInterviewExperience: builder.mutation({
            query: (id) => ({
                url: `/interview-experiences/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: [{ type: 'MyExperiences', id: 'LIST' }],
        }),

    }),
});

export const {
    useGetAllCollegeExperiencesQuery,
    useGetSingleExperienceOfCollegeQuery,
    useGetMyExperiencesQuery,
    useGetMySingleExperienceQuery,
    usePostInterviewExperienceMutation,
    useUpdateInterviewExperienceMutation,
    useDeleteInterviewExperienceMutation,
} = experienceApi;

export default experienceApi;
