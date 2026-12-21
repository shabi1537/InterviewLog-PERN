import React from 'react'
import { useNavigate } from 'react-router-dom'


export const CardButton = ({ label, onClick }) => {

    const navigate = useNavigate()

    const navigateRoute =
        (label === 'Delete Account' && '/manage-account/delete-account') ||
        (label === 'Deactivate Account' && '/manage-account/deactivate-account') ||
        (label === 'Change Password' && '/manage-account/change-password') ||
        (label === 'Edit Profile' && '/manage-account/edit-profile')


    return (
        <>
            <button
                type="button"
                className={`hover:cursor-pointer hover:opacity-80 ${['Delete Account', 'Deactivate Account'].includes(label) ? 'text-red-700 font-medium' : ''}`}
                disabled={!onClick && !navigateRoute}
                onClick={onClick || (() => navigate(navigateRoute))}
            >
                {label}
            </button>

        </>
    )
}
