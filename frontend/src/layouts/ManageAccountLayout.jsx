import React from 'react'
import { UserNavbar } from '../components/UserNavbar/UserNavbar'
import { Outlet } from 'react-router-dom'

export const ManageAccountLayout = () => {
  return (
    <>
      <UserNavbar />
      <Outlet />
    </>
  )
}
