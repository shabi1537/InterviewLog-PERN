import React, { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useGetProfileQuery, useUpdateUserMutation } from '../../../services/userApi'
import { StyledSelect } from '../../../components/Signup/StyledSelect'
import { BallTriangleLoader } from '../../../components/Loader/BallTriangleLoader'
import { startYears, endYears, branches, specializations } from '../../../constants/formOptions'

const presetAvatars = Array.from({ length: 7 }, (_, index) => `avatar_${index + 1}.png`)

export const EditProfile = () => {
    const [form, setForm] = useState({ fullName: '', startYear: '', endYear: '',
        branch: '', specialization: '', avatarKey: '' })
    const [feedback, setFeedback] = useState('')
    const initialized = useRef(false)
    const { data, isLoading: profileLoading, isError: profileError } = useGetProfileQuery()
    const profile = data?.data
    const [updateUser, { isLoading }] = useUpdateUserMutation()

    useEffect(() => {
        if (!profile || initialized.current) return
        setForm({ fullName: profile.full_name || '', startYear: String(profile.start_date || ''),
            endYear: String(profile.end_date || ''), branch: profile.branch || '',
            specialization: profile.stream || '', avatarKey: profile.avatar_key || '' })
        initialized.current = true
    }, [profile])

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (isLoading || !profile) return
        setFeedback('')
        const values = { full_name: form.fullName.trim(), start_date: form.startYear,
            end_date: form.endYear, branch: form.branch, stream: form.specialization,
            avatar_key: form.avatarKey }
        const payload = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
            value !== '' && String(value) !== String(profile[key] ?? '')))
        if (!Object.keys(payload).length) { setFeedback('No changes to save.'); return }
        try {
            await updateUser(payload).unwrap()
            setFeedback('Profile updated successfully.')
        } catch (error) {
            setFeedback(error?.data?.errors?.join(' ') || error?.data?.message || 'Could not update profile.')
        }
    }

    if (profileLoading) return <BallTriangleLoader />
    if (profileError || !profile) return <p role="alert" className="pt-24 text-center">Could not load your profile.</p>

    return <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
        <div className="bg-white shadow-lg rounded-xl w-full max-w-2xl p-8 border border-gray-100">
            <h2 className="text-2xl font-bold text-center mb-8">Edit Your Profile</h2>
            <p className="text-sm text-gray-600 mb-4">College: {profile.college?.name || 'Unavailable'}</p>
            {feedback && <p role="status" className="text-sm mb-4">{feedback}</p>}
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label htmlFor="editFullName" className="block mb-1 text-sm font-medium">Full Name</label>
                    <input id="editFullName" type="text" value={form.fullName} minLength={3} maxLength={50}
                        onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" /></div>
                <div><label className="block mb-1 text-sm font-medium">Start Year</label>
                    <StyledSelect name="startYear" value={form.startYear} options={startYears}
                        onChange={(event) => setForm({ ...form, startYear: event.target.value })} placeholder="Select Start Year" /></div>
                <div><label className="block mb-1 text-sm font-medium">End Year</label>
                    <StyledSelect name="endYear" value={form.endYear} options={endYears}
                        onChange={(event) => setForm({ ...form, endYear: event.target.value })} placeholder="Select End Year" /></div>
                <div><label className="block mb-1 text-sm font-medium">Branch</label>
                    <StyledSelect name="branch" value={form.branch} options={branches}
                        onChange={(event) => setForm({ ...form, branch: event.target.value })} placeholder="Select Branch" /></div>
                <div><label className="block mb-1 text-sm font-medium">Specialization</label>
                    <StyledSelect name="specialization" value={form.specialization} options={specializations}
                        onChange={(event) => setForm({ ...form, specialization: event.target.value })} placeholder="Select Specialization" /></div>
                <fieldset className="md:col-span-2"><legend className="block mb-1 text-sm font-medium">Choose Avatar (Optional)</legend>
                    <div className="flex gap-4 mt-2 flex-wrap">{presetAvatars.map((avatar) => <button key={avatar}
                        type="button" aria-label={`Choose ${avatar}`} aria-pressed={form.avatarKey === avatar}
                        onClick={() => setForm({ ...form, avatarKey: avatar })}>
                        <img src={`/avatars/${avatar}`} alt="" className={`h-16 w-16 object-cover rounded-full border-2 ${form.avatarKey === avatar ? 'border-blue-800' : 'border-gray-400'}`} />
                    </button>)}</div></fieldset>
                <div className="md:col-span-2 flex justify-end items-center gap-5">
                    <NavLink to="/profile" className="bg-gray-400 text-white px-3 py-2 mt-7 rounded-xl">Back</NavLink>
                    <button type="submit" disabled={isLoading} className="bg-blue-500 text-white px-3 py-2 mt-7 rounded-xl disabled:opacity-50">
                        {isLoading ? 'Updating...' : 'Update'}</button>
                </div>
            </form>
        </div>
    </div>
}
