import React, { useState } from 'react'
import { UserNavbar } from '../../components/UserNavbar/UserNavbar'
import { useNavigate, useParams } from 'react-router-dom'
import { SignupLoginPageLoader } from '../../components/Loader/SignupLoginPageLoader'
import { useGetSingleCollegePeopleQuery } from '../../services/collegeUsersApi'
import { ProfileItem } from '../../components/ProfilePage/ProfileItem'
import { GridHeaderButton } from '../../components/ProfilePage/GridHeaderButton'
import { AccountLock } from '../../components/OtherUser/AccountLock'
import { IoPersonAdd } from "react-icons/io5";
import { GiCrossMark } from "react-icons/gi";
import { GiCheckMark } from "react-icons/gi";
import { useAcceptFriendRequestMutation, useRejectFriendRequestMutation, useUnfriendMutation, useBlockUserMutation, useCancelSentFriendRequestMutation, useSendFriendRequestMutation, useUnblockUserMutation } from '../../services/friendshipApi'
import { FriendshipStatusBtn } from '../../components/OtherUser/FriendshipStatusBtn'
import { useOpenChat } from '../../hooks/useOpenChat'

export const UserPage = () => {


    //states
    const [selectedGridHeader, setSelectedGridHeader] = useState('Posts')
    const [actionError, setActionError] = useState('')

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

    const [sendFriendRequest, { isLoading: sendRequestLoading }] = useSendFriendRequestMutation()
    const [cancelSentFriendRequest, { isLoading: cancelSentRequestLoading }] = useCancelSentFriendRequestMutation()
    const [acceptFriendRequest, { isLoading: acceptReqLoading }] = useAcceptFriendRequestMutation()
    const [blockUser, {isLoading: blockLoading }] = useBlockUserMutation()
    const [unblockUser, { isLoading: unblockLoading }] = useUnblockUserMutation()
    const [rejectFriendRequest, { isLoading: rejectLoading }] = useRejectFriendRequestMutation()
    const [unfriend, { isLoading: unfriendLoading }] = useUnfriendMutation()
    const { openChat, openingChat } = useOpenChat()
    const busy = sendRequestLoading || cancelSentRequestLoading || acceptReqLoading || rejectLoading || unfriendLoading || blockLoading || unblockLoading || openingChat
    const runAction = async (action) => {
        if (busy) return
        setActionError('')
        try { await action().unwrap() }
        catch (error) { setActionError(error?.data?.message || 'Friendship action failed. Please try again.') }
    }


    //functions
    const handleGridBar = (id) => {
        if (id === 'Posts') {
            setSelectedGridHeader('Posts')
        }
        else if (id === 'Experiences') {
            setSelectedGridHeader('Experiences')
        }


    }

    const handleAddFriend = () => runAction(() => sendFriendRequest(id))

    const handleCancelFriendRequest = () => runAction(() => cancelSentFriendRequest(userData?.data?.friendshipId))

    const handleConfirmFriendRequest = () => runAction(() => acceptFriendRequest(userData?.data?.friendshipId))
    const handleRejectFriendRequest = () => runAction(() => rejectFriendRequest(userData?.data?.friendshipId))
    const handleUnfriend = () => runAction(() => unfriend(id))
    const handleMessage = async () => {
        setActionError('')
        try { await openChat(id) }
        catch (error) { setActionError(error?.data?.message || 'Could not open chat.') }
    }

    const handleBlock = () => runAction(() => blockUser(id))

    const handleUnblock = () => runAction(() => unblockUser(id))

    if (userLoading) {
        return <SignupLoginPageLoader />
    }
    if (userError || !userData?.data?.user) return <><UserNavbar /><main className="pt-28 p-6" role="alert">This profile is unavailable.</main></>


    return (
        <>

            <UserNavbar />

            <main className="min-h-screen bg-gray-50 pt-24 px-4 md:px-10">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">

                    <div className="flex flex-col w-full max-w-sm items-center gap-2 bg-white shadow-lg rounded-md p-5 border border-gray-100">

                        <img
                            src={`/avatars/${userData?.data?.user?.avatar_key?.endsWith('.png') ? userData.data.user.avatar_key : `${userData?.data?.user?.avatar_key || 'default'}.png`}`}
                            alt="Profile Avatar"
                            className="h-32 w-32 rounded-full object-cover shadow-md"
                        />


                        <div className="text-2xl font-medium text-gray-800">{userData?.data?.user?.full_name ?? ''}</div>
                        {actionError && <p role="alert" className="text-red-600">{actionError}</p>}


                        {/* ADD FRIEND */}
                        {userData?.data?.connectionStatus === 'NONE' && (
                            <FriendshipStatusBtn
                                icon={<IoPersonAdd />}
                                btnColor='bg-blue'
                                label="Add Friend"
                                loading={busy}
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
                                    loading={busy}
                                    handleClick={handleCancelFriendRequest}
                                />
                            ) : (
                                <FriendshipStatusBtn
                                    icon={<GiCheckMark />}
                                    btnColor='bg-slate'
                                    label="Confirm"
                                    loading={busy}
                                    handleClick={handleConfirmFriendRequest}
                                />
                            )
                        )}
                        {userData?.data?.connectionStatus === 'PENDING' && userData?.data?.senderId !== userData?.data?.loggedInUserId && <FriendshipStatusBtn label="Reject" loading={busy} handleClick={handleRejectFriendRequest} />}

                        {/* FRIENDS */}
                        {userData?.data?.connectionStatus === 'ACCEPTED' && <FriendshipStatusBtn label="Unfriend" loading={busy} handleClick={handleUnfriend} />}
                        {userData?.data?.connectionStatus === 'ACCEPTED' && <FriendshipStatusBtn label="Message" loading={busy} handleClick={handleMessage} />}


                        <ProfileItem label="Branch" value={userData?.data?.user?.branch} />
                        <ProfileItem label="College" value={userData?.data?.user?.college?.name} />
                        <ProfileItem label="District" value={userData?.data?.user?.college?.district_name} />
                        <ProfileItem label="State" value={userData?.data?.user?.college?.state_name} />
                        <ProfileItem label="Specialization" value={userData?.data?.user?.stream} />
                        <ProfileItem label="Start Year" value={userData?.data?.user?.start_date} />
                        <ProfileItem label="End Year" value={userData?.data?.user?.end_date} />

                        {/* BLOCKED */}

                        {userData?.data?.connectionStatus === 'BLOCKED' && userData?.data?.blockedBy === userData?.data?.loggedInUserId ? (
                            <FriendshipStatusBtn
                                // icon={<GiCrossMark />}
                                btnColor='bg-slate'
                                label="Unblock"
                                loading={busy}
                                handleClick={handleUnblock}
                            />) : userData?.data?.connectionStatus !== 'BLOCKED' && (
                            <FriendshipStatusBtn
                                // icon={<GiCrossMark />}
                                btnColor='bg-slate'
                                label="Block"
                                loading={busy}
                                handleClick={handleBlock}
                            />
                        )}
                        {userData?.data?.connectionStatus === 'BLOCKED' && userData?.data?.blockedBy !== userData?.data?.loggedInUserId && <p>Friendship unavailable</p>}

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
                        {selectedGridHeader === 'Posts' && userData?.data?.connectionStatus !== 'NONE' &&
                            <p>No public profile posts are available.</p>}


                        {selectedGridHeader === 'Experiences' &&
                            userData?.data?.connectionStatus === 'ACCEPTED' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                                    <p>Approved interviews from your college are available in college experiences.</p>
                                    <button type="button" onClick={() => navigate('/my-college-experiences')}>
                                        Browse college experiences
                                    </button>
                                </div>
                            )}
                        {selectedGridHeader === 'Experiences' && userData?.data?.connectionStatus !== 'ACCEPTED' &&
                            <p>Interview experiences are available to accepted friends through the college feed.</p>}

                    </div>
                </div>


            </main>
        </>
    )
}
