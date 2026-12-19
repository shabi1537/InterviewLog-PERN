import React, { useEffect, useState } from 'react';
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar';
import { useDeleteInterviewExperienceMutation, useGetMySingleExperienceQuery } from '../../../services/experienceApi';
import { useNavigate, useParams } from 'react-router-dom';
import { UpdateExperienceLoader } from '../../../components/Loader/UpdateExperienceLoader';



export const ViewExperience = () => {

    const params = useParams()
    const navigate = useNavigate()
    const id = params.id

    const { data: response, isLoading, error: experienceError } = useGetMySingleExperienceQuery(id)
    const [deleteInterviewExperience, { isLoading: loadingDeleteExp, error: deleteError }] = useDeleteInterviewExperienceMutation()



    const handleDeleteClick = async (e) => {
        e.preventDefault()
        try {
            await deleteInterviewExperience(id).unwrap()
            navigate('/profile')
        } catch (error) {
            console.log('error in viewing', error)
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
                                <h2 className="text-2xl font-semibold">{response?.data?.experience?.title}</h2>
                                <p className="mt-1 text-sm opacity-90">{response?.data?.experience?.company_name} • {response?.data?.experience?.role}</p>
                            </div>
                            {response?.data?.isMine && (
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
                            {/* Difficulty & Job Type */}
                            <div className="flex flex-wrap gap-4">
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium capitalize">
                                    Difficulty: {response?.data?.experience?.difficulty}
                                </span>
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    Job Type: {response?.data?.experience?.job_type}
                                </span>
                                <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full font-medium">
                                    Date: {new Date(response?.data?.experience?.interview_date).toLocaleDateString('en-IN')}
                                </span>
                            </div>

                            {/* Description */}
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-gray-700">Experience Details</h3>
                                <p className="text-gray-700 whitespace-pre-line">{response?.data?.experience?.description}</p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="bg-gray-50 px-6 py-4 text-right">

                        </div>
                    </div>
                </div>
            </main>
        </>
    );
};

