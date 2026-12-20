import React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserNavbar } from "../../../components/UserNavbar/UserNavbar";
import { useSelector } from "react-redux";
import { ProfileItem } from "../../../components/ProfilePage/ProfileItem";
import { GridHeaderButton } from "../../../components/ProfilePage/GridHeaderButton";
import { FriendsModal } from "../../../components/ProfilePage/Friends/FriendsModal";
import { mockExperiences } from '../../../constants/mockExperiences'

import { MdModeEditOutline } from "react-icons/md";
import { ExperienceCard } from "../../../components/ExperiencePage/ExperienceCard";
import { MyExperienceCard } from "../../../components/ProfilePage/MyExperiences/MyExperienceCard";
import { useGetMyExperiencesQuery } from "../../../services/experienceApi";
import { UpdateExperienceLoader } from "../../../components/Loader/UpdateExperienceLoader";
import { ProfilePageExperienceLoader } from "../../../components/Loader/ProfilePageExperienceLoader";
import { useGetProfileQuery } from "../../../services/userApi";
import { SignupLoginPageLoader } from "../../../components/Loader/SignupLoginPageLoader";
import { BallTriangleLoader } from "../../../components/Loader/BallTriangleLoader";


export const Me = () => {

  //states
  const [isPostsOpen, setIsPostsOpen] = useState(true)
  const [isMyExperiencesOpen, setIsMyExperiencesOpen] = useState(true)
  const [selectedGridHeader, setSelectedGridHeader] = useState('Posts')

  //constants
  const gridHeaderItemList = ['Posts', 'Experiences']

  //hooks
  const navigate = useNavigate();

  //RTK
  const { data: experiences, isLoading: isExperiencesLoading, isError: experiencesError } = useGetMyExperiencesQuery(undefined, {
    skip: selectedGridHeader !== 'Experiences',
  });

  const {data: userData, isLoading: userLoading, error:userError} = useGetProfileQuery()


  //functions
  const handleGridBar = (id) => {
    console.log(id)
    if (id === 'Posts') {
      setSelectedGridHeader('Posts')
      setIsPostsOpen(true)
      setIsMyExperiencesOpen(false)
    }
    else if (id === 'Experiences') {
      setSelectedGridHeader('Experiences')
      setIsMyExperiencesOpen(true)
      setIsPostsOpen(false)
      handleExpClick()
    }


  }

  const handleExpClick = () => {
    console.log(experiences)
  }

  
  if (userLoading){
    return <BallTriangleLoader/>
  }

  return (
    <>
      {/* Navbar */}
      <UserNavbar />

      {/* Main Profile Section */}
      <main className="min-h-screen bg-gray-50 pt-24 px-25">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-20">

          <div className="flex flex-col w-xs items-center gap-2 h-120 bg-white shadow-lg rounded-md p-5 border border-gray-100">

            <img
              src={`/avatars/${userData?.data?.avatar_key || 'default.png'}`}
              alt="Profile Avatar"
              className="h-32 w-32 rounded-full object-cover shadow-md"
            />


            <div className="text-2xl font-medium text-gray-800">{userData?.data?.full_name ?? ''}</div>

            <button onClick={() => navigate('/manage-account/edit-profile')} className="flex justify-center items-center gap-1 mb-3 hover:bg-blue-400 cursor-pointer bg-blue-500 py-1 px-7 rounded-3xl text-white font-medium">
              <div>Edit Profile</div>
              <div><MdModeEditOutline /></div>
            </button>

            <ProfileItem label="Email" value={userData?.data?.email} />
            <ProfileItem label="Branch" value={userData?.data?.branch} />
            <ProfileItem label="Specialization" value={userData?.data?.stream} />
            <ProfileItem label="Start Year" value={userData?.data?.start_date} />
            <ProfileItem label="End Year" value={userData?.data?.end_date} />

            <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
              {/* Avatar */}


              {/* User Info */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">

              </div>
            </div>


            <div className="bg-red-500 mt-20 text-center">
              {userData?.data?.role}
            </div>
          </div>



          <div className="flex flex-col items-center w-full max-w-xl gap-4 p-3 border-t border-gray-300">

            <div className=" w-full flex justify-center gap-14 md:gap-32">

              {gridHeaderItemList.map((item, idx) => {
                return <GridHeaderButton
                  key={idx} label={item}
                  onClick={() => handleGridBar(`${item}`)}
                  selectedGridHeader={selectedGridHeader}
                />
              })}
            </div>

            {selectedGridHeader === 'Experiences' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                {isExperiencesLoading ? (
                  <ProfilePageExperienceLoader w='60' h='60' />
                ) : experiencesError ? <p role="alert">Could not load your experiences.</p> :
                (experiences?.data ?? []).length === 0 ? <p>No interview experiences yet.</p> : (
                  experiences.data.map((exp) => (
                    <MyExperienceCard onClick={() => navigate(`/experience/${exp.id}`)} key={exp.id} experience={exp} />
                  ))
                )}
              </div>
            )}

          </div>
        </div>


      </main>
    </>
  );
};

