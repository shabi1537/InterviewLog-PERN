import React from 'react'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import authReducer, { markAuthChecked, setUser } from '../features/auth/authSlice'
import { UserRoute } from './UserRoute'
import { AdminRoute } from './AdminRoute'
import { PublicRoute } from './PublicRoute'

const guest = authReducer(undefined, markAuthChecked())
const user = authReducer(undefined, setUser({ id: 42, role: 'USER' }))
const admin = authReducer(undefined, setUser({ id: 43, role: 'ADMIN' }))

function renderRoute(Guard, auth, path = '/protected') {
  const store = configureStore({ reducer: { auth: authReducer }, preloadedState: { auth } })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<Guard />}>
            <Route path={path} element={<div>Protected content</div>} />
          </Route>
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/profile" element={<div>Profile page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe('route guards', () => {
  it('redirects guests from an ordinary protected route', () => {
    renderRoute(UserRoute, guest)
    expect(screen.getByText('Login page')).toBeTruthy()
  })

  it('allows signed-in users to enter an ordinary protected route', () => {
    renderRoute(UserRoute, user)
    expect(screen.getByText('Protected content')).toBeTruthy()
  })

  it('redirects ordinary users from an admin route', () => {
    renderRoute(AdminRoute, user)
    expect(screen.getByText('Profile page')).toBeTruthy()
  })

  it('allows admins to enter an admin route', () => {
    renderRoute(AdminRoute, admin)
    expect(screen.getByText('Protected content')).toBeTruthy()
  })

  it('allows guests to enter a public route', () => {
    renderRoute(PublicRoute, guest)
    expect(screen.getByText('Protected content')).toBeTruthy()
  })

  it('redirects signed-in users from a public route', () => {
    renderRoute(PublicRoute, user)
    expect(screen.getByText('Profile page')).toBeTruthy()
  })
})
