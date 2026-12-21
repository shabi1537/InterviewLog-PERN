import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { act, render, waitFor } from '@testing-library/react'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import authReducer, { setUser } from '../features/auth/authSlice'
import { baseApi, resetRefreshFailure } from '../services/baseApi'
import { ChatConnectionManager } from './ChatConnectionManager'

const { socket, handlers } = vi.hoisted(() => {
  const handlers = new Map()
  const socket = {
    on: vi.fn((event, callback) => handlers.set(event, callback)),
    off: vi.fn((event) => handlers.delete(event)),
    connect: vi.fn(), disconnect: vi.fn(),
  }
  return { socket, handlers }
})
vi.mock('../services/chatSocket', () => ({
  getChatSocket: () => socket,
  disconnectChatSocket: () => socket.disconnect(),
}))

const reply = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json' },
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  handlers.clear()
  resetRefreshFailure()
})

it('reconnects a rejected socket through the shared single-refresh API flow', async () => {
  let meCalls = 0
  let refreshCalls = 0
  vi.stubGlobal('fetch', vi.fn(async (request) => {
    if (request.url.endsWith('/auth/refresh')) {
      refreshCalls++
      return reply(200, { success: true })
    }
    if (request.url.endsWith('/auth/me')) {
      meCalls++
      return meCalls === 1 ? reply(401, { errorCode: 'TOKEN_EXPIRED' }) :
        reply(200, { data: { id: 'synthetic-user', role: 'USER' } })
    }
    throw new Error(`Unexpected request: ${request.url}`)
  }))
  const store = configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  })
  store.dispatch(setUser({ id: 'synthetic-user', role: 'USER' }))
  const view = render(<Provider store={store}><ChatConnectionManager /></Provider>)
  expect(socket.connect).toHaveBeenCalledTimes(1)
  await act(async () => { handlers.get('connect_error')({ message: 'UNAUTHORIZED' }) })
  await waitFor(() => expect(socket.connect).toHaveBeenCalledTimes(2))
  expect(refreshCalls).toBe(1)
  expect(meCalls).toBe(2)
  view.unmount()
  expect(socket.disconnect).toHaveBeenCalled()
})
