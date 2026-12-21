import React from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Me } from './Me'
import { EditProfile } from '../ManageAccount/EditProfile'
import { ManageAccount } from '../ManageAccount/ManageAccount'
import { useGetProfileQuery, useGetMyStatsQuery, useUpdateUserMutation } from '../../../services/userApi'
import { useGetMyExperiencesQuery } from '../../../services/experienceApi'
import { useGetMyFriendsQuery } from '../../../services/friendshipApi'

vi.mock('../../../components/UserNavbar/UserNavbar', () => ({ UserNavbar: () => null }))
vi.mock('../../../components/Loader/BallTriangleLoader', () => ({ BallTriangleLoader: () => null }))
vi.mock('../../../components/Loader/ProfilePageExperienceLoader', () => ({ ProfilePageExperienceLoader: () => null }))
vi.mock('../../../components/UserNavbar/SideBar/RequestsModal', () => ({
  RequestsModal: () => <div data-testid="pending-requests-modal">Pending requests loaded</div>,
}))
vi.mock('../../../services/userApi', () => ({
  useGetProfileQuery: vi.fn(), useGetMyStatsQuery: vi.fn(), useUpdateUserMutation: vi.fn(),
}))
vi.mock('../../../services/experienceApi', () => ({ useGetMyExperiencesQuery: vi.fn() }))
vi.mock('../../../services/friendshipApi', () => ({
  useGetMyFriendsQuery: vi.fn(), useLazyGetBlockedUserQuery: vi.fn(() => [vi.fn(), {}]),
  useLazyGetSentFriendRequestsQuery: vi.fn(() => [vi.fn(), {}]),
  useCancelSentFriendRequestMutation: vi.fn(() => [vi.fn(), {}]),
  useUnblockUserMutation: vi.fn(() => [vi.fn(), {}]),
}))

const user = { id: 'user-1', full_name: 'Real Student', email: 'owner@example.invalid',
  branch: 'CSE', stream: 'B.Tech', start_date: '2022', end_date: '2026', role: 'USER',
  avatar_key: 'default', college: { id: 'college-1', name: 'Canonical College',
    district_name: 'West', state_name: 'Delhi' } }

beforeEach(() => {
  useGetProfileQuery.mockReturnValue({ data: { data: user }, isLoading: false, isError: false })
  useGetMyStatsQuery.mockReturnValue({ data: { data: { total: 0, approved: 0, pending: 0, rejected: 0 } },
    isLoading: false, isError: false })
  useGetMyFriendsQuery.mockReturnValue({ data: { data: [] }, isLoading: false, isError: false })
  useGetMyExperiencesQuery.mockReturnValue({ data: { data: [] }, isLoading: false, isError: false })
  useUpdateUserMutation.mockReturnValue([vi.fn(), { isLoading: false }])
})

it('renders owner email, canonical college, zero statistics and an experience empty state', () => {
  render(<MemoryRouter><Me /></MemoryRouter>)
  expect(screen.getByText('Real Student')).toBeTruthy()
  expect(screen.getByText('owner@example.invalid')).toBeTruthy()
  expect(screen.getByText('Canonical College')).toBeTruthy()
  const stats = screen.getByRole('region', { name: 'Interview statistics' })
  expect(within(stats).getAllByText('0')).toHaveLength(4)
  expect(screen.getByText('No interview experiences yet.')).toBeTruthy()
})

it('submits only changed editable profile fields and shows success', async () => {
  const update = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }))
  useUpdateUserMutation.mockReturnValue([update, { isLoading: false }])
  render(<MemoryRouter><EditProfile /></MemoryRouter>)
  expect(screen.getByText(/College: Canonical College/)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Updated Student' } })
  fireEvent.click(screen.getByRole('button', { name: 'Update' }))
  await waitFor(() => expect(update).toHaveBeenCalledWith({ full_name: 'Updated Student' }))
  expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Profile updated successfully.')
})

it('opens the existing pending-request modal from Manage Account', () => {
  render(<MemoryRouter><ManageAccount /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Pending Requests' }))
  expect(screen.getByTestId('pending-requests-modal')).toBeTruthy()
})
