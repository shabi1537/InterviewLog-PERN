import React, { useState } from 'react'
import { useChangePasswordMutation } from '../../../services/userApi'
import { useNavigate } from 'react-router-dom'

export const ChangePassword = () => {

    const [oldPassword, setOldPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [feedback, setFeedback] = useState('')
    const navigate = useNavigate()

    const [changePassword, { isLoading }] = useChangePasswordMutation()

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (isLoading) return
        setFeedback('')
        if (oldPassword === newPassword) {
            setFeedback('New password must be different from the old password.')
            return
        }

        const payload = {
            oldPassword, newPassword
        }

        try {
            await changePassword(payload).unwrap()
            navigate('/login', { replace: true, state: { notice: 'Password changed. Please sign in again.' } })
        } catch (err) {
            setFeedback(err?.data?.errors?.join(' ') || err?.data?.message || 'Could not change password.')
        }
    }

    return (
        <main className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
            <div className="bg-white shadow-md rounded-xl w-full max-w-md py-12 px-6 border border-gray-100">

                <h1 className='text-2xl font-bold text-center mb-8'>Change Password </h1>
                {feedback && <p role="alert" className="mb-4 text-red-600">{feedback}</p>}

                <form onSubmit={handleSubmit} className='grid grid-cols-1 gap-6'>

                    <div>
                        <label className="block mb-1 text-sm font-medium" htmlFor="oldpassword">
                            Old Password:
                        </label>
                        <input
                            id='oldpassword'
                            type={showPassword ? 'text' : 'password'}
                            value={oldPassword}
                            name='oldPassword'
                            placeholder='....'
                            required
                            onChange={(e) => setOldPassword(e.target.value)}
                            className='w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm'
                        />
                    </div>

                    <div>
                        <label className='block mb-1 text-sm font-medium' htmlFor="newpassword">
                            New Password:
                        </label>

                        <input
                            id='newpassword'
                            type={showPassword ? 'text' : 'password'}
                            value={newPassword}
                            name='newPassword'
                            placeholder='••••••••'
                            required
                            onChange={(e) => setNewPassword(e.target.value)}
                            className='w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm' />

                        <div className='flex justify-end items-center gap-1 mt-2'>
                            <label className='text-sm font-normal' htmlFor="showpassword">
                                Show password
                            </label>
                            <input
                                id='showpassword'
                                type="checkbox"
                                checked={showPassword}
                                onChange={() => setShowPassword(prev => !prev)}
                            />
                        </div>
                    </div>



                    <button
                        type='submit'
                        disabled={isLoading}
                        className='bg-blue-600 text-white py-2 mt-2 rounded-xl hover:cursor-pointer hover:bg-blue-500 transition font-medium shadow-md'>
                        {isLoading ? 'Changing...' : 'Submit'}
                    </button>

                </form>

            </div>
        </main>
    )
}
