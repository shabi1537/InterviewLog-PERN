import React, { useEffect, useState } from 'react'
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar'
import { Select } from '../../../components/ExperiencePage/PostExperience/Select';
import { useNavigate, useParams } from 'react-router-dom';
import { useDeleteInterviewExperienceMutation, useGetMySingleExperienceQuery, useUpdateInterviewExperienceMutation } from '../../../services/experienceApi';
import { UpdateExperienceLoader } from '../../../components/Loader/UpdateExperienceLoader';

export const UpdateExperience = () => {

    //states
    const [actionError, setActionError] = useState('')
    const [resume, setResume] = useState(null)
    const [removeResume, setRemoveResume] = useState(false)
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

    const handleResumeChange = (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        if (!/\.pdf$/i.test(file.name) || file.type !== 'application/pdf' || file.size === 0 || file.size > 5 * 1024 * 1024) {
            setActionError('Choose a PDF resume no larger than 5 MB.')
            setResume(null)
            event.target.value = ''
            return
        }
        setActionError('')
        setResume(file)
        setRemoveResume(false)
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loadingUpdateExp || loadingDeleteExp) return
        setActionError('')
        try {
            const payload = resume ? new FormData() : { ...formData, ...(removeResume && { remove_resume: true }) }
            if (resume) {
                Object.entries(formData).forEach(([key, value]) => payload.append(key, value))
                payload.append('resume', resume)
            }
            await updateInterviewExperience({ id, formData: payload }).unwrap()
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
                            <section className="rounded-xl border border-gray-200 p-4 space-y-2">
                                <label htmlFor="update-resume" className="block text-sm font-medium">Interview resume <span className="text-gray-500">(optional)</span></label>
                                {response?.data?.experience?.resume_filename && !removeResume &&
                                    <p className="text-sm">Current: {response.data.experience.resume_filename}</p>}
                                {removeResume && <p className="text-sm text-red-600">Current resume will be removed after you save.</p>}
                                <p className="text-xs text-gray-500">Choose a PDF up to 5 MB to replace it.</p>
                                <input id="update-resume" type="file" accept=".pdf,application/pdf" onChange={handleResumeChange}
                                    className="block w-full text-sm" />
                                {resume && <p className="text-sm">Selected: {resume.name} ({(resume.size / 1024).toFixed(0)} KB)</p>}
                                <div className="flex gap-4 text-sm">
                                    {resume && <button type="button" onClick={() => { setResume(null); document.getElementById('update-resume').value = '' }}
                                        className="text-red-600">Clear selection</button>}
                                    {response?.data?.experience?.resume_filename && <button type="button" onClick={() => { setResume(null); setRemoveResume(!removeResume); document.getElementById('update-resume').value = '' }}
                                        className="text-blue-600">{removeResume ? 'Keep current resume' : 'Remove current resume'}</button>}
                                </div>
                                <p className="text-xs text-gray-500">You, moderators, and students at your college after approval can access the resume. Remove unnecessary personal information before sharing.</p>
                            </section>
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
