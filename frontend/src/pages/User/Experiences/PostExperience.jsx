import React, { useState } from "react";
import { UserNavbar } from "../../../components/UserNavbar/UserNavbar";
import { useNavigate } from "react-router-dom";
import { Select } from "../../../components/ExperiencePage/PostExperience/Select";
import { usePostInterviewExperienceMutation } from "../../../services/experienceApi";

export const PostExperience = () => {
    const navigate = useNavigate();

    const [postInterviewExperience, { isLoading }] = usePostInterviewExperienceMutation()
    const [submissionError, setSubmissionError] = useState('')
    const [resume, setResume] = useState(null)

    const [formData, setFormData] = useState({
        title: "",
        company_name: "",
        role: "",
        difficulty: "medium",
        job_type: "",
        interview_date: "",
        description: "",
    });


    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleResumeChange = (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        if (!/\.pdf$/i.test(file.name) || file.type !== 'application/pdf' || file.size === 0 || file.size > 5 * 1024 * 1024) {
            setSubmissionError('Choose a PDF resume no larger than 5 MB.')
            setResume(null)
            event.target.value = ''
            return
        }
        setSubmissionError('')
        setResume(file)
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return
        setSubmissionError('')
        try {
            const payload = resume ? new FormData() : formData
            if (resume) {
                Object.entries(formData).forEach(([key, value]) => payload.append(key, value))
                payload.append('resume', resume)
            }
            const response = await postInterviewExperience(payload).unwrap()
            navigate(`/experience/${response.data.id}`)
        } catch (err) {
            setSubmissionError(err?.data?.errors?.[0] || err?.data?.message || 'Could not post experience. Please try again.')
        }

    };

    return (
        <>
            <UserNavbar />

            <main className="min-h-screen bg-gray-50 pt-28 px-4">
                <div className="max-w-3xl mx-auto">
                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold">
                            Share Your Interview Experience
                        </h1>
                        <p className="text-gray-600 mt-1">
                            Help juniors by sharing your honest interview journey.
                        </p>
                    </div>

                    {/* Form Card */}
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
                            <label htmlFor="interview-resume" className="block text-sm font-medium">Upload resume <span className="text-gray-500">(optional)</span></label>
                            <p className="text-xs text-gray-500">PDF only, up to 5 MB.</p>
                            <input id="interview-resume" type="file" accept=".pdf,application/pdf" onChange={handleResumeChange}
                                className="block w-full text-sm" />
                            {resume && <div className="flex items-center gap-3 text-sm">
                                <span>{resume.name} ({(resume.size / 1024).toFixed(0)} KB)</span>
                                <button type="button" onClick={() => { setResume(null); document.getElementById('interview-resume').value = '' }}
                                    className="text-red-600">Remove</button>
                            </div>}
                            <p className="text-xs text-gray-500">Your resume is available to you, moderators, and students at your college after approval. Remove unnecessary personal information before sharing.</p>
                        </section>
                        {submissionError && <p role="alert" className="text-red-600">{submissionError}</p>}
                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="px-6 py-2 bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-400 disabled:opacity-50"
                            >
                                {isLoading ? "Uploading and posting..." : "Post Experience"}
                            </button>
                        </div>

                        {/* Footer Note */}
                        <p className="text-xs text-gray-500">
                            Your experience will be reviewed before being published.
                        </p>
                    </form>
                </div>
            </main>
        </>
    );
};
