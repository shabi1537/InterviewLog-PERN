import React from 'react'
import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Dashboard } from './Dashboard'

vi.mock('../../../services/baseApi', () => ({ apiBaseUrl: 'https://api.example.invalid/v1/api/' }))
vi.mock('../../../components/UserNavbar/UserNavbar', () => ({ UserNavbar: () => null }))
vi.mock('../../../components/AdminDashboard/PendingExpCard/ExperienceCard', () => ({
  ExperienceCard: ({ onClick }) => <button onClick={onClick}>Open pending interview</button>,
}))
vi.mock('../../../services/adminApi', () => ({
  useGetPendingExperiencesQuery: () => ({ data: { data: { experiences: [{ id: 'synthetic-id' }], pagination: {} } } }),
  useGetApprovedExperiencesQuery: () => ({}),
  useGetRejectedExperiencesQuery: () => ({}),
  useGetSinglePendingExperienceQuery: () => ({ data: { data: {
    title: 'Synthetic interview', company_name: 'Example', role: 'Engineer',
    description: 'Synthetic detail', resume_filename: 'synthetic.pdf',
  } } }),
  useApproveExperienceMutation: () => [vi.fn(), { isLoading: false }],
  useRejectExperienceMutation: () => [vi.fn(), { isLoading: false }],
}))

it('uses the configured API origin for guarded admin resume links', () => {
  render(<Dashboard />)
  fireEvent.click(screen.getByRole('button', { name: 'Open pending interview' }))
  expect(screen.getByRole('link', { name: 'View Resume' }).getAttribute('href')).toBe(
    'https://api.example.invalid/v1/api/admin/interviews/pending/synthetic-id/resume')
  expect(screen.getByRole('link', { name: 'Download Resume' }).getAttribute('href')).toBe(
    'https://api.example.invalid/v1/api/admin/interviews/pending/synthetic-id/resume?download=1')
})
