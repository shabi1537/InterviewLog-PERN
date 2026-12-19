import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'


export const CardButton = ({ label, onClick }) => {

    const navigate = useNavigate()

    const navigateRoute =
        (label === 'Delete Account' && '/manage-account/delete-account') ||
        (label === 'Deactivate Account' && '/manage-account/deactivate-account') ||
        (label === 'Change Password' && '/manage-account/change-password') ||
        (label === 'Edit Profile' && '/manage-account/edit-profile')


    const handleClick = (label) => {

        console.log('button clicked')
        navigate(`${navigateRoute}`)
    }

    return (
        <>
            <button
                className={`hover:cursor-pointer hover:opacity-80 ${['Delete Account', 'Deactivate Account'].includes(label) ? 'text-red-700 font-medium' : ''}`}
                onClick={['Blocked Accounts', 'Sent Requests'].includes(label) ? onClick : () => handleClick(label)}
            >
                {label}
            </button>

        </>
    )
}
