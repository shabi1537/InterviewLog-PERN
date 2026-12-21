import React, { useState } from 'react';
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar';
import { useDeleteInterviewExperienceMutation, useGetMySingleExperienceQuery, useGetSingleExperienceOfCollegeQuery } from '../../../services/experienceApi';
import { apiBaseUrl } from '../../../services/baseApi';
import { useNavigate, useParams } from 'react-router-dom';
import { UpdateExperienceLoader } from '../../../components/Loader/UpdateExperienceLoader';
import { FiFileText } from 'react-icons/fi';



export const ViewExperience = ({ source = 'mine' }) => {

    const params = useParams()
    const navigate = useNavigate()
    const id = params.id
    const isCollege = source === 'college'
    const [actionError, setActionError] = useState('')

    const { data: ownerResponse, isLoading: ownerLoading, error: ownerError } = useGetMySingleExperienceQuery(id,
        { skip: isCollege, refetchOnMountOrArgChange: true })
    const { data: collegeResponse, isLoading: collegeLoading, error: collegeError } = useGetSingleExperienceOfCollegeQuery(id,
        { skip: !isCollege, refetchOnMountOrArgChange: true })
    const [deleteInterviewExperience, { isLoading: loadingDeleteExp }] = useDeleteInterviewExperienceMutation()
    const experience = isCollege ? collegeResponse?.data : ownerResponse?.data?.experience
    const isLoading = isCollege ? collegeLoading : ownerLoading
    const experienceError = isCollege ? collegeError : ownerError
    const resumePath = `${apiBaseUrl.replace(/\/+$/, '')}/interview-experiences/${isCollege ? 'college/' : ''}${encodeURIComponent(id)}/resume`



    const handleDeleteClick = async (e) => {
        e.preventDefault()
        if (loadingDeleteExp || !window.confirm('Delete this interview experience?')) return
        setActionError('')
        try {
            await deleteInterviewExperience(id).unwrap()
            navigate('/profile')
        } catch (error) {
            setActionError(error?.data?.message || 'Could not delete experience.')
        }
    }

    if (isLoading || loadingDeleteExp) {
        return (
            <>
                <UserNavbar />
                <main className="min-h-screen bg-gray-50 pt-28 px-4">
                    <div className="max-w-3xl mx-auto text-center py-50 text-gray-500">
                        <UpdateExperienceLoader h='60' w='60' />
                    </div>
                </main>
            </>
        );
    }

    if (experienceError || !experience) {
        return <><UserNavbar /><main className="min-h-screen pt-28 text-center text-red-600">Interview experience unavailable.</main></>
    }



    return (
        <>
            <UserNavbar />

            <main className="min-h-screen bg-gray-50 pt-28 px-4">
                <div className="max-w-3xl mx-auto">
                    <h1 className="text-3xl font-bold mb-6 text-gray-800">
                        Interview Experience
                    </h1>

                    {/* Experience Card */}
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                        {/* Header */}
                        <div className="flex justify-between items-center bg-gray-400 text-white px-6 py-4">
                            <div>
                                <h2 className="text-2xl font-semibold">{experience.title}</h2>
                                <p className="mt-1 text-sm opacity-90">{experience.company_name} • {experience.role}</p>
                            </div>
                            {!isCollege && ownerResponse?.data?.isMine && (
                                <div className='flex justify-between items-center gap-3'>
                                    <button
                                        onClick={() => navigate(`/update-experience/${id}`)}
                                        className="px-6 py-2 bg-black text-white rounded-xl hover:bg-gray-800 transition shadow-gray-600 shadow-lg">
                                        Edit
                                    </button>

                                    <button
                                        onClick={handleDeleteClick}
                                        className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl shadow-black/40 shadow-lg transition">
                                        Delete
                                    </button>
                                </div>
                            )

                            }

                        </div>

                        {/* Body */}
                        <div className="p-6 space-y-5">
                            {!isCollege && <div>
                                <span className="font-medium">Status: {experience.status}</span>
                                {experience.status === 'REJECTED' && experience.rejection_reason &&
                                    <p className="text-red-700">Reason: {experience.rejection_reason}</p>}
                            </div>}
                            {/* Difficulty & Job Type */}
                            <div className="flex flex-wrap gap-4">
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium capitalize">
                                    Difficulty: {experience.difficulty}
                                </span>
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    Job Type: {experience.job_type}
                                </span>
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    Date: {new Date(experience.interview_date).toLocaleDateString('en-IN')}
                                </span>
                            </div>

                            {/* Description */}
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-gray-700">Experience Details</h3>
                                <p className="text-gray-700 whitespace-pre-line">{experience.description}</p>
                            </div>
                            {experience.resume_filename && <section className="rounded-xl border border-gray-200 p-4">
                                <h3 className="font-semibold flex items-center gap-2"><FiFileText aria-hidden="true" /> Resume</h3>
                                <p className="text-sm text-gray-600 mt-1">{experience.resume_filename}</p>
                                <div className="flex gap-4 mt-3 text-sm text-blue-600">
                                    <a href={resumePath} target="_blank" rel="noopener noreferrer">View Resume</a>
                                    <a href={`${resumePath}?download=1`}>Download Resume</a>
                                </div>
                            </section>}
                        </div>

                        {actionError && <p role="alert" className="px-6 pt-4 text-red-600">{actionError}</p>}
                        {/* Footer */}
                        <div className="bg-gray-50 px-6 py-4 text-right">

                        </div>
                    </div>
                </div>
            </main>
        </>
    );
};

