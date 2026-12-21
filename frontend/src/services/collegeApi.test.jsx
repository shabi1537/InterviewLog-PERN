import { afterEach, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { baseApi } from './baseApi'
import { collegeApi } from './collegeApi'

afterEach(() => vi.unstubAllGlobals())

it('omits the first-page cursor and preserves the server cursor on later pages', async () => {
  const seen = []
  vi.stubGlobal('fetch', vi.fn(async (request) => {
    seen.push(new URL(request.url))
    return new Response(JSON.stringify({ success: true, data: { items: [], hasMore: false, nextCursor: null } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  })
  await store.dispatch(collegeApi.endpoints.getColleges.initiate({ q: 'amity', cursor: null, limit: 20 }))
  expect(seen[0].pathname).toBe('/api/colleges')
  expect(seen[0].search).toBe('?q=amity&limit=20')
  const cursor = 'WyJBbWl0eSBVbml2ZXJzaXR5LCBEZWxoaSIsIjExMTExMTExLTExMTEtNDExMS04MTExLTExMTExMTExMTExMSJd'
  await store.dispatch(collegeApi.endpoints.getColleges.initiate({ q: 'amity', cursor, limit: 20 }))
  expect(seen[1].searchParams.get('cursor')).toBe(cursor)
  expect(seen[1].searchParams.get('q')).toBe('amity')
})
