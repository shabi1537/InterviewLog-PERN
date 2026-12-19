import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

export const AdminRoute = () => {

    const { user, authChecked, role } = useSelector(state => state.auth);

     if (!authChecked) return null;  

    if (!user) {
        return <Navigate to='/login' replace />
    }
    else if (role !== 'ADMIN') {
        return <Navigate to='/profile' replace />
    }

    return <Outlet />
}

