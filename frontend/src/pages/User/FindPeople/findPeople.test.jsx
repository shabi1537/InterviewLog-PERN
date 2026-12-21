import React from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { FindPeople } from './FindPeople'
import { useGetCollegePeoplesQuery } from '../../../services/collegeUsersApi'
import { useSendFriendRequestMutation } from '../../../services/friendshipApi'

vi.mock('../../../services/collegeUsersApi', () => ({ useGetCollegePeoplesQuery: vi.fn() }))
vi.mock('../../../services/friendshipApi', () => ({ useSendFriendRequestMutation: vi.fn() }))
vi.mock('../../../components/UserNavbar/UserNavbar', () => ({ UserNavbar: () => null }))
vi.mock('../../../components/FindPeople/PeopleCard', () => ({ PeopleCard: ({ user }) => <p>{user.full_name}</p> }))
vi.mock('../../../components/Loader/SignupLoginPageLoader', () => ({ SignupLoginPageLoader: () => <p>Loading...</p> }))

beforeEach(() => {
  useSendFriendRequestMutation.mockReturnValue([vi.fn(), { isLoading: false }])
  useGetCollegePeoplesQuery.mockReturnValue({ currentData: { data: [] }, isLoading: false, isFetching: false })
})

it('shows the empty and failed discovery states', () => {
  const view = render(<FindPeople />)
  expect(screen.getByText('No more people found from your college.')).toBeTruthy()
  useGetCollegePeoplesQuery.mockReturnValue({ error: { status: 503 }, isLoading: false, isFetching: false })
  view.rerender(<FindPeople />)
  expect(screen.getByRole('alert').textContent).toContain('Could not load people')
})

it('requests bounded pages and shows only the first ten records', () => {
  const people = Array.from({ length: 11 }, (_, index) => ({ id: String(index), full_name: `Student ${index}` }))
  useGetCollegePeoplesQuery.mockReturnValue({ currentData: { data: people }, isLoading: false, isFetching: false })
  render(<FindPeople />)
  expect(useGetCollegePeoplesQuery).toHaveBeenCalledWith({ limit: 11, offset: 0 })
  expect(screen.queryByText('Student 10')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(useGetCollegePeoplesQuery).toHaveBeenCalledWith({ limit: 11, offset: 10 })
})
