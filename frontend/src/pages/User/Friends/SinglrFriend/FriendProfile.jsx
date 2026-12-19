import React, { useState } from 'react'

import { LuMessageCircleMore } from "react-icons/lu";
import { ProfileItem } from '../../../../components/ProfilePage/ProfileItem';
import { BsThreeDots } from "react-icons/bs";
import { useParams } from 'react-router-dom';
import { UserNavbar } from '../../../../components/UserNavbar/UserNavbar';

export const FriendProfile = () => {

    const [isThreeDotsOpen, setIsThreeDotsOpen] = useState(false)
    const params = useParams()


    return (

        <>
            <UserNavbar/>

            <main className='min-h-screen pt-24 px-20 bg-gary-50'>

                <div className='w-full flex items-center justify-between px-4'>


                    <div className='relative bg-white flex flex-col gap-4 items-center w-full max-w-sm rounded-2xl shadow-2xl p-3'>



                        <button onClick={() => setIsThreeDotsOpen(prev => !prev)} className='absolute top-6 text-xl right-3'><BsThreeDots /></button>

                        <img
                            className='h-36 w-36'
                            src="/avatars/avatar_7.png" alt="" />

                        <div className='font-medium text-xl'>Shagun</div>

                        {/* <div className='flex justify-center items-center gap-4'>
                            
                        </div> */}
                        <div className='px-5 cursor-pointer py-1 shadow-lg  rounded-3xl hover:bg-blue-100 '><LuMessageCircleMore className='text-2xl text-blue-600' /></div>

                        <ProfileItem label="Email" value='hhhhhh' />
                        <ProfileItem label="Branch" value='hhhhhh' />
                        <ProfileItem label="Specialization" value='hhhhhh' />



                    </div>

                    <div className='bg-white rounded-2xl'>
                        <div>{params.id}</div>
                        <div>dd</div>
                    </div>
                </div>
            </main>
        </>
    )
}
