import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MdModeEditOutline } from 'react-icons/md'
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar'
import { ProfileItem } from '../../../components/ProfilePage/ProfileItem'
import { GridHeaderButton } from '../../../components/ProfilePage/GridHeaderButton'
import { MyExperienceCard } from '../../../components/ProfilePage/MyExperiences/MyExperienceCard'
import { ProfilePageExperienceLoader } from '../../../components/Loader/ProfilePageExperienceLoader'
import { BallTriangleLoader } from '../../../components/Loader/BallTriangleLoader'
import { useGetMyExperiencesQuery } from '../../../services/experienceApi'
import { useGetProfileQuery, useGetMyStatsQuery } from '../../../services/userApi'
import { useGetMyFriendsQuery } from '../../../services/friendshipApi'

export const Me = () => {
  const [selectedGridHeader, setSelectedGridHeader] = useState('Experiences')
  const navigate = useNavigate()
  const profile = useGetProfileQuery()
  const stats = useGetMyStatsQuery(undefined, { refetchOnMountOrArgChange: true })
  const friends = useGetMyFriendsQuery()
  const experiences = useGetMyExperiencesQuery(undefined, {
    skip: selectedGridHeader !== 'Experiences',
    refetchOnMountOrArgChange: true,
  })
  const user = profile.data?.data
  const counts = stats.data?.data

  if (profile.isLoading) return <BallTriangleLoader />

  return <>
    <UserNavbar />
    <main className="min-h-screen bg-gray-50 pt-24 px-4 md:px-10 pb-10">
      {profile.isError || !user ? <p role="alert">Could not load your profile. Please refresh.</p> :
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <section className="flex flex-col w-full max-w-sm items-center gap-2 bg-white shadow-lg rounded-md p-5 border border-gray-100">
            <img src={`/avatars/${user.avatar_key?.endsWith('.png') ? user.avatar_key : `${user.avatar_key || 'default'}.png`}`}
              alt="Profile Avatar" className="h-32 w-32 rounded-full object-cover shadow-md" />
            <h1 className="text-2xl font-medium text-gray-800">{user.full_name}</h1>
            <button type="button" onClick={() => navigate('/manage-account/edit-profile')}
              className="flex justify-center items-center gap-1 mb-3 hover:bg-blue-400 bg-blue-500 py-1 px-7 rounded-3xl text-white font-medium">
              Edit Profile <MdModeEditOutline />
            </button>
            <ProfileItem label="Email" value={user.email} />
            <ProfileItem label="College" value={user.college?.name} />
            <ProfileItem label="District" value={user.college?.district_name} />
            <ProfileItem label="State" value={user.college?.state_name} />
            <ProfileItem label="Branch" value={user.branch} />
            <ProfileItem label="Specialization" value={user.stream} />
            <ProfileItem label="Start Year" value={user.start_date} />
            <ProfileItem label="End Year" value={user.end_date} />
            <ProfileItem label="Role" value={user.role} />
            <button type="button" onClick={() => navigate('/friends')} className="text-blue-700 underline mt-3">
              Friends: {friends.isLoading ? 'Loading...' : friends.isError ? 'Unavailable' : friends.data?.data?.length ?? 0}
            </button>
          </section>

          <div className="flex flex-col items-center w-full gap-5 border-t border-gray-300 pt-4">
            <section className="w-full bg-white rounded-xl shadow p-4" aria-label="Interview statistics">
              <h2 className="font-semibold mb-3">Interview statistics</h2>
              {stats.isLoading ? <p>Loading statistics...</p> : stats.isError || !counts ?
                <p role="alert">Could not load interview statistics.</p> : <>
                  <ProfileItem label="Total" value={counts.total} />
                  <ProfileItem label="Approved" value={counts.approved} />
                  <ProfileItem label="Pending" value={counts.pending} />
                  <ProfileItem label="Rejected" value={counts.rejected} />
                </>}
            </section>
            <div className="w-full flex justify-center gap-8" role="tablist" aria-label="Profile content">
              {['Posts', 'Experiences'].map((item) => <GridHeaderButton key={item} label={item}
                onClick={() => setSelectedGridHeader(item)} selectedGridHeader={selectedGridHeader} />)}
            </div>
            {selectedGridHeader === 'Posts' && <p>No profile posts are available.</p>}
            {selectedGridHeader === 'Experiences' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {experiences.isLoading ? <ProfilePageExperienceLoader w="60" h="60" /> :
                experiences.isError ? <p role="alert">Could not load your experiences.</p> :
                (experiences.data?.data ?? []).length === 0 ? <p>No interview experiences yet.</p> :
                experiences.data.data.map((exp) => <MyExperienceCard
                  onClick={() => navigate(`/experience/${exp.id}`)} key={exp.id} experience={exp} />)}
            </div>}
          </div>
        </div>}
    </main>
  </>
}
