import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ForgotPassword } from './ForgotPassword'
import { ResetPassword } from './ResetPassword'
import { useForgotPasswordMutation, useResetPasswordMutation, useVerifyResetTokenQuery } from '../../services/authApi'

vi.mock('../../services/authApi', () => ({
  useForgotPasswordMutation: vi.fn(),
  useResetPasswordMutation: vi.fn(),
  useVerifyResetTokenQuery: vi.fn(),
}))
vi.mock('../../components/Navbar/Logo', () => ({ Logo: () => <div>Logo</div> }))
vi.mock('../../components/Navbar/Buttons', () => ({ Buttons: () => <div>Button</div> }))

const requestReset = vi.fn()
const resetPassword = vi.fn()

beforeEach(() => {
  requestReset.mockReset().mockReturnValue({ unwrap: async () => ({ success: true }) })
  resetPassword.mockReset().mockReturnValue({ unwrap: async () => ({ success: true }) })
  useForgotPasswordMutation.mockReturnValue([requestReset, { isLoading: false }])
  useResetPasswordMutation.mockReturnValue([resetPassword, { isLoading: false }])
  useVerifyResetTokenQuery.mockReturnValue({ isSuccess: true, isError: false, isLoading: false })
})
afterEach(() => vi.clearAllMocks())

describe('password recovery pages', () => {
  it('submits a normalized email and shows generic feedback', async () => {
    render(<MemoryRouter><ForgotPassword /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: ' Test@Example.Invalid ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reset Password' }))
    await waitFor(() => expect(requestReset).toHaveBeenCalledWith({ email: 'test@example.invalid' }))
    expect(screen.getByText('If an account exists, a reset link has been sent.')).toBeTruthy()
  })

  it('takes the token from the query string and redirects after reset', async () => {
    render(
      <MemoryRouter initialEntries={['/reset-password?token=synthetic-token']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<div>Login destination</div>} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByPlaceholderText('Enter new password'), { target: { value: 'new-password' } })
    fireEvent.change(screen.getByPlaceholderText('Re-enter new password'), { target: { value: 'new-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reset Password' }))
    await waitFor(() => expect(resetPassword).toHaveBeenCalledWith({
      token: 'synthetic-token', newPassword: 'new-password', confirmPassword: 'new-password',
    }))
    await waitFor(() => expect(screen.getByText('Login destination')).toBeTruthy())
  })

  it('disables reset when the link is missing', () => {
    useVerifyResetTokenQuery.mockReturnValue({ isSuccess: false, isError: false, isLoading: false })
    render(<MemoryRouter><ResetPassword /></MemoryRouter>)
    expect(screen.getByText('Reset link is missing.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reset Password' }).disabled).toBe(true)
  })
})
