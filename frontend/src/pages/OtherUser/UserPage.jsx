import React, { useState } from 'react'
import { UserNavbar } from '../../components/UserNavbar/UserNavbar'
import { useNavigate, useParams } from 'react-router-dom'
import { SignupLoginPageLoader } from '../../components/Loader/SignupLoginPageLoader'
import { useGetSingleCollegePeopleQuery } from '../../services/collegeUsersApi'
import { MdModeEditOutline } from "react-icons/md";
import { ProfileItem } from '../../components/ProfilePage/ProfileItem'
import { GridHeaderButton } from '../../components/ProfilePage/GridHeaderButton'
import { AccountLock } from '../../components/OtherUser/AccountLock'
import { IoPersonAdd } from "react-icons/io5";
import { GiCrossMark } from "react-icons/gi";
import { GiCheckMark } from "react-icons/gi";
import { AiFillMessage } from "react-icons/ai";
import { useAcceptFriendRequestMutation, useBlockUserMutation, useCancelSentFriendRequestMutation, useSendFriendRequestMutation, useUnblockUserMutation } from '../../services/friendshipApi'
import { FriendshipStatusBtn } from '../../components/OtherUser/FriendshipStatusBtn'

export const UserPage = () => {


    //states
    const [isPostsOpen, setIsPostsOpen] = useState(true)
    const [isMyExperiencesOpen, setIsMyExperiencesOpen] = useState(true)
    const [selectedGridHeader, setSelectedGridHeader] = useState('Posts')

    //constants
    const gridHeaderItemList = ['Posts', 'Experiences']

    //hooks
    const navigate = useNavigate()
    const params = useParams()

    const id = params.id
    //console.log('user id', id)

    //rtk
    const { data: userData, isLoading: userLoading, error: userError } = useGetSingleCollegePeopleQuery(id, {
        refetchOnMountOrArgChange: true,
    })

    const [sendFriendRequest, { isLoading: sendRequestLoading, isError: sendRequestError }] = useSendFriendRequestMutation()
    const [cancelSentFriendRequest, { isLoading: cancelSentRequestLoading, isError: cancelSentRequestError }] = useCancelSentFriendRequestMutation()
    const [acceptFriendRequest, { isLoading: acceptReqLoading, isError: acceptReqError }] = useAcceptFriendRequestMutation()
    const [blockUser, {isLoading: blockLoading, isError: blockError}] = useBlockUserMutation()
    const [unblockUser, { isLoading: unblockLoading, isError: unblockError }] = useUnblockUserMutation()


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

    const handleAddFriend = async () => {
        try {
            await sendFriendRequest(userData?.data?.user?.id ?? '').unwrap()
            console.log('req sent successfully....')
        } catch (error) {
            console.log('errrror : ', sendRequestError)
        }
    }

    const handleCancelFriendRequest = async () => {
        try {
            await cancelSentFriendRequest(userData?.data?.friendshipId ?? '').unwrap()
            console.log('req cancelled successfully....')
        } catch (error) {
            console.log('error while cancelling req : ', error)
        }
    }

    const handleConfirmFriendRequest = async () => {
        try {
            await acceptFriendRequest(userData?.data?.friendshipId ?? '').unwrap()
        } catch (error) {
            console.log('error while accepting req : ', error)
        }
    }

    const handleBlock = async() => {
        try {
            await blockUser(id).unwrap()
            console.log('blocking successful..')
        } catch (error) {
            console.log('error while blocking ', error)
        }
    }

    const handleUnblock = async () => {
        try {
            await unblockUser(id ?? '').unwrap()
            console.log('Unblock successful')
        } catch (error) {
            console.log('Error while unblocking : ', error)
        }
    }

    if (userLoading) {
        return <SignupLoginPageLoader />
    }


    return (
        <>

            <UserNavbar />

            <main className="min-h-screen bg-gray-50 pt-24 px-25">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-20">

                    <div className="flex flex-col w-xs items-center gap-2 h-115 bg-white shadow-lg rounded-md p-5 border border-gray-100">

                        <img
                            src={`/avatars/${userData?.data?.user?.avatar_key || 'default.png'}`}
                            alt="Profile Avatar"
                            className="h-32 w-32 rounded-full object-cover shadow-md"
                        />


                        <div className="text-2xl font-medium text-gray-800">{userData?.data?.user?.full_name ?? ''}</div>


                        {/* ADD FRIEND */}
                        {userData?.data?.connectionStatus === 'NONE' && (
                            <FriendshipStatusBtn
                                icon={<IoPersonAdd />}
                                btnColor='bg-blue'
                                label="Add Friend"
                                loading={sendRequestLoading}
                                handleClick={handleAddFriend}
                            />
                        )}

                        {/* PENDING */}
                        {userData?.data?.connectionStatus === 'PENDING' && (
                            userData?.data?.senderId === userData?.data?.loggedInUserId ? (
                                <FriendshipStatusBtn
                                    icon={<GiCrossMark />}
                                    btnColor='bg-slate'
                                    label="Cancel"
                                    loading={cancelSentRequestLoading}
                                    handleClick={handleCancelFriendRequest}
                                />
                            ) : (
                                <FriendshipStatusBtn
                                    icon={<GiCheckMark />}
                                    btnColor='bg-slate'
                                    label="Confirm"
                                    loading={sendRequestLoading}
                                    handleClick={handleConfirmFriendRequest}
                                />
                            )
                        )}

                        {/* {userData?.data?.connectionStatus === 'BLOCKED' && (

                            <FriendshipStatusBtn
                                icon={<GiCrossMark />}
                                btnColor='bg-slate'
                                label="Unblock"
                                loading={unblockLoading}
                                handleClick={handleUnblock}
                            />
                        )} */}      

                        {/* FRIENDS */}
                        {userData?.data?.connectionStatus === 'ACCEPTED' && (

                            <FriendshipStatusBtn
                                // icon={<AiFillMessage />}
                                btnColor='bg-slate'
                                label="Message"
                                loading={cancelSentRequestLoading}
                                handleClick={handleCancelFriendRequest}
                            />
                        )}


                        <ProfileItem label="Branch" value={userData?.data?.user?.branch} />
                        <ProfileItem label="Specialization" value={userData?.data?.user?.stream} />
                        <ProfileItem label="Start Year" value={userData?.data?.user?.start_date} />
                        <ProfileItem label="End Year" value={userData?.data?.user?.end_date} />

                        {/* BLOCKED */}

                        {userData?.data?.connectionStatus === 'BLOCKED' ? (
                            <FriendshipStatusBtn
                                // icon={<GiCrossMark />}
                                btnColor='bg-slate'
                                label="Unblock"
                                loading={unblockLoading}
                                handleClick={handleUnblock}
                            />) : (
                            <FriendshipStatusBtn
                                // icon={<GiCrossMark />}
                                btnColor='bg-slate'
                                label="Block"
                                loading={blockLoading}
                                handleClick={handleBlock}
                            />
                        )}

                        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
                            {/* Avatar */}


                            {/* User Info */}
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">

                            </div>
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

                        {userData?.data?.connectionStatus === 'NONE' && <AccountLock />}


                        {selectedGridHeader === 'Experiences' &&
                            userData?.data?.connectionStatus === 'ACCEPTED' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                                    {isExperiencesLoading ? (
                                        <ProfilePageExperienceLoader w='60' h='60' />
                                    ) : (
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
    )
}
