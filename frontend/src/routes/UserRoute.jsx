import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

export const UserRoute = () => {

    const { user, authChecked, role } = useSelector(state => state.auth);

    if (!authChecked) {
        return null; //  wait for bootstrap
    }

    if (!user) {
        return <Navigate to='/login' replace />
    }

    return <Outlet />
}
