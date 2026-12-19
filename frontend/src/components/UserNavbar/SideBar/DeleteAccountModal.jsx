import React, { useState } from 'react'

export const DeleteAccountModal = () => {

    cosnt[password, setPassword] = useState('')

    const handleSubmit = async (e) => {

        e.preventDefault()



    }
    return (
        <div className='flex items-center justify-center'>
            <h2 className="text-1xl font-bold text-center mb-8">
                Enter Your Password
            </h2>
            <form onSubmit={handleSubmit} className='grid grid-cols-1'>

                <div>
                    <label htmlFor="password">Password</label>
                    <input
                        type="password"
                        placeholder="••••••••"
                        id="password"
                        value={password}
                        required
                        onChange={(e) => setPassword(e.target.value)}
                        className=''
                    />
                </div>

            </form>
        </div>
    )
}

