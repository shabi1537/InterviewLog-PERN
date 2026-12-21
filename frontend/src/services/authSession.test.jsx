import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { render, screen, waitFor } from '@testing-library/react'
import authReducer, { setUser } from '../features/auth/authSlice'
import { AuthBootstrap } from '../app/AuthBootstrap'
import { authApi } from './authApi'
import { baseApi, resetRefreshFailure } from './baseApi'

vi.mock('../components/Loader/AuthBootstarpLoader', () => ({
  AuthBootstarpLoader: () => <div>Loading</div>,
}))

const account = { id: 'synthetic-user', email: 'session@example.invalid', role: 'USER' }
const probeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({ secondSessionProbe: builder.query({ query: () => '/private-session-probe' }) }),
})
const reply = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json' },
})
const storeForTest = () => configureStore({
  reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
  middleware: (getDefault) => getDefault().concat(baseApi.middleware),
})

beforeEach(() => resetRefreshFailure())
afterEach(() => vi.unstubAllGlobals())

describe('session client', () => {
  it('restores a user after an expired access token and one refresh', async () => {
    let meCalls = 0
    let refreshCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshCalls++
        return reply(200, { success: true })
      }
      if (request.url.endsWith('/auth/me')) {
        meCalls++
        return meCalls === 1
          ? reply(401, { errorCode: 'TOKEN_EXPIRED' })
          : reply(200, { data: account })
      }
      throw new Error(`Unexpected request: ${request.url}`)
    }))
    const store = storeForTest()
    render(<Provider store={store}><AuthBootstrap><div>Protected content</div></AuthBootstrap></Provider>)
    await waitFor(() => expect(screen.getByText('Protected content')).toBeTruthy())
    expect(store.getState().auth.user).toEqual(account)
    expect(refreshCalls).toBe(1)
    expect(meCalls).toBe(2)
  })

  it('clears stale state when refresh fails and does not retry refresh indefinitely', async () => {
    let refreshCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshCalls++
        return reply(401, { errorCode: 'INVALID_REFRESH_TOKEN' })
      }
      return reply(401, { errorCode: 'NO_ACCESS_TOKEN' })
    }))
    const store = storeForTest()
    store.dispatch(setUser(account))
    await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }))
    expect(store.getState().auth.isAuthenticated).toBe(false)
    await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }))
    expect(refreshCalls).toBe(1)
  })

  it('shares one refresh across concurrent expired requests', async () => {
    let refreshed = false
    let refreshCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (request) => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshCalls++
        refreshed = true
        return reply(200, { success: true })
      }
      return refreshed ? reply(200, { data: account }) : reply(401, { errorCode: 'TOKEN_EXPIRED' })
    }))
    const store = storeForTest()
    const [me, probe] = await Promise.all([
      store.dispatch(authApi.endpoints.getMe.initiate()),
      store.dispatch(probeApi.endpoints.secondSessionProbe.initiate()),
    ])
    expect(me.isSuccess).toBe(true)
    expect(probe.isSuccess).toBe(true)
    expect(refreshCalls).toBe(1)
  })

  it('logs out through the API and clears private query cache', async () => {
    vi.stubGlobal('fetch', vi.fn(async (request) => {
      if (request.url.endsWith('/auth/logout')) return reply(200, { success: true })
      throw new Error(`Unexpected request: ${request.url}`)
    }))
    const store = storeForTest()
    store.dispatch(setUser(account))
    await store.dispatch(authApi.endpoints.logout.initiate())
    await waitFor(() => expect(store.getState().auth.isAuthenticated).toBe(false))
    expect(Object.keys(store.getState().api.queries)).toHaveLength(0)
  })

  it('does not refresh a session for public verification and recovery errors', async () => {
    let refreshCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (request) => {
      if (request.url.endsWith('/auth/refresh')) refreshCalls++
      return reply(401, { errorCode: 'TOKEN_EXPIRED' })
    }))
    const store = storeForTest()
    const verification = await store.dispatch(authApi.endpoints.verifyEmail.initiate('invalid-token'))
    const recovery = await store.dispatch(authApi.endpoints.forgotPassword.initiate({ email: 'nobody@example.invalid' }))
    expect(verification.isError).toBe(true)
    expect(recovery.error.status).toBe(401)
    expect(refreshCalls).toBe(0)
  })
})
