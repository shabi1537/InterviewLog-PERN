import { describe, expect, it } from 'vitest'
import reducer, { logout, markAuthChecked, setUser } from './authSlice'

describe('auth state', () => {
  it('starts unauthenticated while the session is unchecked', () => {
    expect(reducer(undefined, { type: 'init' })).toEqual({
      user: null, role: null, isAuthenticated: false, authChecked: false,
    })
  })

  it('stores a synthetic signed-in user and role', () => {
    const user = { id: 42, role: 'USER' }
    expect(reducer(undefined, setUser(user))).toEqual({
      user, role: 'USER', isAuthenticated: true, authChecked: true,
    })
  })

  it('clears a session on logout', () => {
    const signedIn = reducer(undefined, setUser({ id: 42, role: 'ADMIN' }))
    expect(reducer(signedIn, logout())).toEqual({
      user: null, role: null, isAuthenticated: false, authChecked: true,
    })
  })

  it('marks the session check complete for a guest', () => {
    expect(reducer(undefined, markAuthChecked())).toEqual({
      user: null, role: null, isAuthenticated: false, authChecked: true,
    })
  })
})
