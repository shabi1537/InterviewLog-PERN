import { baseApi } from './baseApi'

export const collegeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getColleges: builder.query({
      query: ({ q, cursor, limit = 20 }) => ({
        url: '/colleges',
        params: cursor ? { q, limit, cursor } : { q, limit },
      }),
    }),
  }),
})

export const { useGetCollegesQuery } = collegeApi
