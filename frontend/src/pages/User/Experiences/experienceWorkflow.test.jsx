import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ViewExperience } from './ViewExperience'
import { PostExperience } from './PostExperience'
import { useGetMySingleExperienceQuery, useGetSingleExperienceOfCollegeQuery, useDeleteInterviewExperienceMutation, usePostInterviewExperienceMutation } from '../../../services/experienceApi'

vi.mock('../../../services/experienceApi', () => ({
    useGetMySingleExperienceQuery: vi.fn(),
    useGetSingleExperienceOfCollegeQuery: vi.fn(),
    useDeleteInterviewExperienceMutation: vi.fn(),
    usePostInterviewExperienceMutation: vi.fn(),
}))
vi.mock('../../../components/UserNavbar/UserNavbar', () => ({ UserNavbar: () => <div>Navbar</div> }))
vi.mock('../../../components/Loader/UpdateExperienceLoader', () => ({ UpdateExperienceLoader: () => <div>Loading</div> }))

const experience = {
    id: 'synthetic-id', title: 'Synthetic interview', company_name: 'Synthetic Company',
    role: 'Engineer', difficulty: 'medium', job_type: 'oncampus(internship)',
    interview_date: '2026-01-01', description: 'Synthetic description',
}

beforeEach(() => {
    useGetMySingleExperienceQuery.mockReturnValue({ data: { data: { experience, isMine: true } } })
    useGetSingleExperienceOfCollegeQuery.mockReturnValue({ data: { data: experience } })
    useDeleteInterviewExperienceMutation.mockReturnValue([vi.fn(), { isLoading: false }])
    usePostInterviewExperienceMutation.mockReturnValue([vi.fn(), { isLoading: false }])
})

describe('interview workflow pages', () => {
    it('uses college detail and hides owner actions on college route', () => {
        render(<MemoryRouter initialEntries={['/college/synthetic-id']}><Routes>
            <Route path="/college/:id" element={<ViewExperience source="college" />} />
        </Routes></MemoryRouter>)
        expect(screen.getByText('Synthetic interview')).toBeTruthy()
        expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
        expect(useGetMySingleExperienceQuery).toHaveBeenCalledWith('synthetic-id', { skip: true })
        expect(useGetSingleExperienceOfCollegeQuery).toHaveBeenCalledWith('synthetic-id', { skip: false })
    })

    it('navigates to owner detail after a successful submission', async () => {
        const post = vi.fn().mockReturnValue({ unwrap: async () => ({ data: { id: 'synthetic-id' } }) })
        usePostInterviewExperienceMutation.mockReturnValue([post, { isLoading: false }])
        render(<MemoryRouter initialEntries={['/post']}><Routes>
            <Route path="/post" element={<PostExperience />} />
            <Route path="/experience/:id" element={<div>Owner detail destination</div>} />
        </Routes></MemoryRouter>)
        const form = screen.getByRole('button', { name: 'Post Experience' }).closest('form')
        for (const [name, value] of Object.entries(experience)) {
            if (['id', 'difficulty'].includes(name)) continue
            const input = form.querySelector(`[name="${name}"]`)
            if (input) fireEvent.change(input, { target: { value } })
        }
        fireEvent.submit(form)
        await waitFor(() => expect(post).toHaveBeenCalled())
        await waitFor(() => expect(screen.getByText('Owner detail destination')).toBeTruthy())
    })
})
