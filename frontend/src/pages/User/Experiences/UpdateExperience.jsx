import React, { useEffect, useState } from 'react'
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar'
import { Select } from '../../../components/ExperiencePage/PostExperience/Select';
import { useNavigate, useParams } from 'react-router-dom';
import { useDeleteInterviewExperienceMutation, useGetMySingleExperienceQuery, useUpdateInterviewExperienceMutation } from '../../../services/experienceApi';
import { UpdateExperienceLoader } from '../../../components/Loader/UpdateExperienceLoader';

export const UpdateExperience = () => {

    //states
    const [actionError, setActionError] = useState('')
    const [formData, setFormData] = useState({
        title: "",
        company_name: "",
        role: "",
        difficulty: "medium",
        job_type: "",
        interview_date: "",
        description: "",
    });

    //hooks
    const params = useParams()
    const navigate = useNavigate()

    const id = params.id

    //rtk
    const { data: response, isLoading: loadingExp, error } = useGetMySingleExperienceQuery(id, {
        refetchOnMountOrArgChange:true,
    })
    const [updateInterviewExperience, { isLoading: loadingUpdateExp }] = useUpdateInterviewExperienceMutation()
    const [deleteInterviewExperience, {isLoading: loadingDeleteExp}] = useDeleteInterviewExperienceMutation()

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loadingUpdateExp || loadingDeleteExp) return
        setActionError('')
        try {
            await updateInterviewExperience({ id, formData }).unwrap()
            navigate(`/experience/${id}`)
        } catch (err) {
            setActionError(err?.data?.errors?.[0] || err?.data?.message || 'Could not update experience.')
        }

    };


    const handleDeleteClick = async (e) => {
        e.preventDefault()
        if (loadingUpdateExp || loadingDeleteExp || !window.confirm('Delete this interview experience?')) return
        setActionError('')
        try {
            await deleteInterviewExperience(id).unwrap()
            navigate('/profile')
        } catch (err) {
            setActionError(err?.data?.message || 'Could not delete experience.')
        }
    }


    useEffect(() => {
        if (response?.data?.experience) {
            setFormData({
                title: response.data?.experience?.title || "",
                company_name: response.data?.experience?.company_name || "",
                role: response.data?.experience?.role || "",
                difficulty: response.data?.experience?.difficulty || "medium",
                job_type: response.data?.experience?.job_type || "",
                interview_date: response.data?.experience?.interview_date || "",
                description: response.data?.experience?.description || "",
            });
        }
    }, [response]);



    return (
        <>
            <UserNavbar />


            {loadingExp ? <UpdateExperienceLoader h='70' w='70' /> : error ?
                <main className="min-h-screen pt-28 text-center text-red-600">Interview experience unavailable.</main> :

                <main className="min-h-screen bg-gray-50 pt-28 px-4">
                    <div className="max-w-3xl mx-auto">
                        {/* Header */}

                        <h1 className="text-2xl mb-6 font-bold">
                            Update Your Experience
                        </h1>

                        <form
                            onSubmit={handleSubmit}
                            className="bg-white mb-10 p-6 rounded-xl shadow space-y-5"
                        >
                            {/* Title */}
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Experience Title
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="e.g. Google SDE Internship Interview"
                                    className="w-full px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-200 bg-gray-100"
                                    required
                                />
                            </div>

                            {/* Company + Role */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">
                                        Company Name
                                    </label>
                                    <input
                                        type="text"
                                        name="company_name"
                                        value={formData.company_name}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-200 bg-gray-100"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">
                                        Role
                                    </label>
                                    <input
                                        type="text"
                                        name="role"
                                        value={formData.role}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-200 bg-gray-100"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Difficulty + Job Type */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">
                                        Difficulty
                                    </label>

                                    <Select
                                        name="difficulty"
                                        value={formData.difficulty}
                                        options={[{ label: 'Easy', value: 'easy' }, { label: 'Medium', value: 'medium' }, { label: 'Hard', value: 'hard' }]}
                                        onChange={handleChange}
                                        placeholder="Select Difficulty"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-1">
                                        Job Type
                                    </label>

                                    <Select
                                        name="job_type"
                                        value={formData.job_type}
                                        options={[
                                            {
                                                label: "On-campus (Internship)",
                                                value: "oncampus(internship)",
                                            },
                                            {
                                                label: "On-campus (Internship + Full-time)",
                                                value: "oncampus(internship + fulltime)",
                                            },
                                            {
                                                label: "Off-campus (Internship)",
                                                value: "offcampus(internship)",
                                            },
                                            {
                                                label: "Off-campus (Internship + Full-time)",
                                                value: "offcampus(internship + fulltime)",
                                            },
                                        ]}
                                        onChange={handleChange}
                                        placeholder="Select Job Type"
                                        required
                                    />
                                </div>

                            </div>

                            {/* Interview Date */}
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Interview Date
                                </label>
                                <input
                                    type="date"
                                    name="interview_date"
                                    value={formData.interview_date}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-200 bg-gray-100"
                                    required
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Interview Experience
                                </label>
                                <textarea
                                    name="description"
                                    rows="6"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe rounds, questions, tips, mistakes, and advice..."
                                    className="w-full px-4 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-200 bg-gray-100"
                                    required
                                />
                            </div>

                            {/* Submit */}
                            {actionError && <p role="alert" className="text-red-600">{actionError}</p>}
                            <div className="flex justify-end gap-5">
                                <button
                                    type="submit"
                                    disabled={loadingUpdateExp || loadingDeleteExp}
                                    className="px-6 py-2 bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-400 disabled:opacity-50"
                                >
                                    {loadingUpdateExp ? "Updating..." : "Update"}
                                </button>
                                <button
                                    type="button"
                                    disabled={loadingUpdateExp || loadingDeleteExp}
                                    onClick={handleDeleteClick}
                                    className="px-6 py-2 bg-red-500 text-white font-medium rounded-xl cursor-pointer hover:bg-red-400 disabled:opacity-50"
                                >
                                    {loadingDeleteExp ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>

                            {/* Footer Note */}
                            <p className="text-xs text-gray-500">
                                Your experience will be reviewed before being updated.
                            </p>
                        </form>





                        {/* Form Card */}

                    </div>
                </main>

            }


        </>
    )
}
