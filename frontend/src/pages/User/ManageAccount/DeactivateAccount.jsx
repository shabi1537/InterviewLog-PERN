import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDeactivateAccountMutation } from '../../../services/userApi'

export const DeactivateAccount = () => {

    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const [deactivate, { isLoading }] = useDeactivateAccountMutation()

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (isLoading) return
        setError('')
        try {
            await deactivate(password).unwrap()
            navigate('/login', { replace: true, state: { notice: 'Account deactivated.' } })
        } catch (failure) {
            setError(failure?.data?.message || 'Could not deactivate account.')
        }
    }
    return (
        <main className='min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider'>

            <div className='bg-white shadow-md rounded-xl w-full max-w-md py-12 px-6 border border-gray-100'>

                <h1 className='text-2xl font-bold text-center mb-8'>Deactivate Your Account</h1>
                {error && <p role="alert" className="text-red-600 mb-4">{error}</p>}

                <form className='grid grid-cols-1' onSubmit={handleSubmit}>

                    <div>
                        <label className='block mb-1 text-sm font-medium' htmlFor="password">
                            Password
                        </label>
                        <input
                            id='password'
                            value={password}
                            name='password'
                            required
                            type={showPassword ? 'text' : 'password'}
                            onChange={(e) => setPassword(e.target.value)}
                            className='w-full py-2 px-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm'
                        />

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

                    <button disabled={isLoading} className='bg-red-600 mt-4 py-2 text-white rounded-xl cursor-pointer hover:bg-red-500 transition font-medium shadow-md' type='submit'>
                        {isLoading ? 'Deactivating...' : 'Deactivate'}
                    </button>


                </form>
            </div>

        </main>
    )
}
