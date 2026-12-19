import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

export const PublicRoute = () => {

    const { user, authChecked, role, isAuthenticated } = useSelector(state => state.auth);

    if (!authChecked) {
        return null; //  wait for bootstrap
    }

    if (isAuthenticated) {
        return <Navigate to='/profile' replace />
    }

    return <Outlet />
}

