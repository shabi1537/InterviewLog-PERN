import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserNavbar } from '../../../../components/UserNavbar/UserNavbar.jsx'
import { ExperienceCard } from '../../../../components/ExperiencePage/ExperienceCard.jsx'
import { useGetAllCollegeExperiencesQuery } from '../../../../services/experienceApi.js'

export const AllCollegeExperiences = () => {
    const navigate = useNavigate()
    const [cursor, setCursor] = useState(undefined)
    const [previous, setPrevious] = useState([])
    const { data: response, isLoading, isFetching, isError } = useGetAllCollegeExperiencesQuery(
        { limit: 5, cursor }, { refetchOnMountOrArgChange: true })
    const experiences = response?.data?.experiences ?? []
    const nextCursor = response?.data?.pagination?.nextCursor

    return <>
        <UserNavbar />
        <main className="min-h-screen bg-gray-50 pt-28 px-4">
            <div className="max-w-5xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold">Interview Experiences From Your College</h1>
                    <button type="button" onClick={() => navigate('/post-experience')}
                        className="px-3 py-2 text-white font-medium rounded-xl bg-blue-500 hover:bg-blue-400">Post experience</button>
                </div>
                {isLoading || isFetching ? <p>Loading interviews...</p> : isError ?
                    <p role="alert">Could not load college experiences.</p> : experiences.length === 0 ?
                    <p className="bg-white p-6 rounded-xl">No approved interview experiences on this page.</p> :
                    <div className="space-y-4">{experiences.map(exp =>
                        <ExperienceCard onClick={() => navigate(`/my-college-experiences/${exp.id}`)} key={exp.id} experience={exp} />
                    )}</div>}
                <div className="flex gap-4 my-6">
                    <button type="button" disabled={previous.length === 0 || isFetching}
                        onClick={() => { setCursor(previous[previous.length - 1]); setPrevious(previous.slice(0, -1)) }}>Previous</button>
                    <button type="button" disabled={!nextCursor || isFetching}
                        onClick={() => { setPrevious([...previous, cursor]); setCursor(nextCursor) }}>Next</button>
                </div>
            </div>
        </main>
    </>
}
