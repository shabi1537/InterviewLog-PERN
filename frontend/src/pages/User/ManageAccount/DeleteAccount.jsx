import React, { useState } from 'react'
import { useDeleteAccountMutation } from '../../../services/userApi'
import { useNavigate } from 'react-router-dom'

export const DeleteAccount = () => {

    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const [deleteUser, { isLoading }] = useDeleteAccountMutation()

    const handleSubmit = async(e) => {
        e.preventDefault()
        if (isLoading) return
        setError('')
        try {
            await deleteUser(password).unwrap()
            navigate('/login', { replace: true, state: { notice: 'Account deleted.' } })
        } catch (err) {
            setError(err?.data?.message || 'Could not delete account.')
        }
    }


    return (
        <main className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
            <div className="bg-white shadow-md rounded-xl w-full max-w-md py-12 px-6 border border-gray-100">

                <h2 className="text-2xl font-bold text-center mb-8">Delete Your Account</h2>
                {error && <p role="alert" className="text-red-600 mb-4">{error}</p>}

                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6">
                    {/* password */}
                    <div>
                        <label className="block mb-1 text-sm font-medium" htmlFor="password">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            name="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="••••••••"
                            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                        />
                    </div>


                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="bg-red-600 text-white py-2 mt-2 rounded-xl hover:cursor-pointer hover:bg-red-500 transition font-medium shadow-md"
                    >
                        {isLoading ? 'Deleting...' : 'Delete'}
                    </button>
                </form>


            </div>
        </main>
    )
}
