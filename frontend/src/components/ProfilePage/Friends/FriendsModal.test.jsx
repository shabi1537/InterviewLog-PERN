import React from 'react'
import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FriendsModal } from './FriendsModal'

vi.mock('../../../services/friendshipApi', () => ({
  useGetMyFriendsQuery: () => ({
    data: { data: [
      { id: 'one', full_name: 'Asha Rao', avatar_key: 'default' },
      { id: 'two', full_name: 'Bina Shah', avatar_key: 'avatar-2' },
    ] },
    isLoading: false,
  }),
}))
vi.mock('../../../hooks/useOpenChat', () => ({
  useOpenChat: () => ({ openChat: vi.fn(), openingChat: false }),
}))

it('filters the friends list and keeps profile actions keyboard accessible', () => {
  render(<MemoryRouter><FriendsModal close={vi.fn()} /></MemoryRouter>)
  expect(screen.getByRole('button', { name: /Asha Rao/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /Bina Shah/ })).toBeTruthy()
  fireEvent.change(screen.getByRole('textbox', { name: 'Search friends' }), { target: { value: 'bInA' } })
  expect(screen.queryByRole('button', { name: /Asha Rao/ })).toBeNull()
  expect(screen.getByRole('button', { name: /Bina Shah/ })).toBeTruthy()
  fireEvent.change(screen.getByRole('textbox', { name: 'Search friends' }), { target: { value: 'missing' } })
  expect(screen.getByText('No matching friends')).toBeTruthy()
})
