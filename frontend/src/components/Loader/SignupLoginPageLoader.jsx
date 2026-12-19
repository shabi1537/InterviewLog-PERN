import React from 'react'
import { GuestNavbar } from '../Navbar/GuestNavbar/GuestNavbar'
import { UpdateExperienceLoader } from './UpdateExperienceLoader'

export const SignupLoginPageLoader = () => {
  return (
    <>
    <GuestNavbar/>
    <UpdateExperienceLoader h='60' w='60'/>
    </>
  )
}
