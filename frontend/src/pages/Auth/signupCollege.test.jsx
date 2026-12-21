import React from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SignUp } from './SignUp'
import { CollegeCombobox } from '../../components/Signup/CollegeCombobox'
import { useGetCollegesQuery } from '../../services/collegeApi'
import { useSignupMutation } from '../../services/authApi'

vi.mock('../../services/collegeApi', () => ({ useGetCollegesQuery: vi.fn() }))
vi.mock('../../services/authApi', () => ({ useSignupMutation: vi.fn() }))
vi.mock('../../components/Navbar/GuestNavbar/GuestNavbar', () => ({ GuestNavbar: () => null }))

beforeEach(() => {
  useSignupMutation.mockReturnValue([vi.fn(), { isLoading: false }])
  useGetCollegesQuery.mockImplementation(({ q }) => ({
    currentData: q === 'Synthetic' ? { data: { items: [{
      id: 'college-1', name: 'Synthetic College', district_name: 'West', state_name: 'Delhi',
    }], hasMore: false } } : undefined,
    isFetching: false, isError: false, refetch: vi.fn(),
  }))
})

it('searches, selects a canonical college and clears selection when typed text changes', async () => {
  render(<MemoryRouter><SignUp /></MemoryRouter>)
  const input = screen.getByRole('combobox', { name: 'College' })
  fireEvent.change(input, { target: { value: 'Synthetic' } })
  const choice = await screen.findByRole('option', { name: /Synthetic College/ })
  fireEvent.click(choice)
  expect(screen.getByText(/Selected: Synthetic College/)).toBeTruthy()
  fireEvent.change(input, { target: { value: 'Something else' } })
  expect(screen.queryByText(/Selected: Synthetic College/)).toBeNull()
  expect(screen.queryByRole('textbox', { name: 'College name' })).toBeNull()
})

it('shows a search error without allowing arbitrary college creation', async () => {
  useGetCollegesQuery.mockReturnValue({ isFetching: false, isError: true, refetch: vi.fn() })
  render(<MemoryRouter><SignUp /></MemoryRouter>)
  fireEvent.change(screen.getByRole('combobox', { name: 'College' }), { target: { value: 'Synthetic' } })
  expect((await screen.findByRole('alert')).textContent).toContain('Search failed')
  expect(screen.queryByRole('textbox', { name: 'College name' })).toBeNull()
})

it('loads one cursor page, then resets results and cursor for a new term', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const college = (id, name) => ({ id, name, district_name: 'Central', state_name: 'Delhi' })
  useGetCollegesQuery.mockImplementation(({ q, cursor }) => {
    const pages = {
      'Delhi:': { items: [college('one', 'Delhi College One')], hasMore: true, nextCursor: 'server-cursor-2' },
      'Delhi:server-cursor-2': { items: [college('two', 'Delhi College Two')], hasMore: false, nextCursor: null },
      'Mumbai:': { items: [college('three', 'Mumbai College')], hasMore: false, nextCursor: null },
    }
    return { currentData: pages[`${q}:${cursor || ''}`] ? { data: pages[`${q}:${cursor || ''}`] } : undefined,
      isFetching: false, isError: false, refetch: vi.fn() }
  })
  render(<CollegeCombobox selected={null} onSelect={vi.fn()} />)
  const input = screen.getByRole('combobox', { name: 'College' })
  fireEvent.change(input, { target: { value: 'Delhi' } })
  expect(await screen.findByRole('option', { name: /Delhi College One/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Load more colleges' }))
  expect(await screen.findByRole('option', { name: /Delhi College Two/ })).toBeTruthy()
  fireEvent.change(input, { target: { value: 'Mumbai' } })
  expect(await screen.findByRole('option', { name: /Mumbai College/ })).toBeTruthy()
  expect(screen.queryByRole('option', { name: /Delhi College/ })).toBeNull()
  expect(useGetCollegesQuery.mock.calls.some(([args]) => args.q === 'Mumbai' && args.cursor === null)).toBe(true)
  vi.unstubAllGlobals()
})
