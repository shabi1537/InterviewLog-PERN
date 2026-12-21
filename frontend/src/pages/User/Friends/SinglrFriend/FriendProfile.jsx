import React from 'react'
import { Link, useParams } from 'react-router-dom';
import { UserNavbar } from '../../../../components/UserNavbar/UserNavbar';
import { useGetFriendQuery } from '../../../../services/friendshipApi';
import { useOpenChat } from '../../../../hooks/useOpenChat';
import { avatarUrl } from '../../../../utils/avatar';

export const FriendProfile = () => {

    const params = useParams()
    const { data, isLoading, error } = useGetFriendQuery(params.id)
    const friend = data?.data
    const { openChat, openingChat } = useOpenChat()
    const [chatError, setChatError] = React.useState('')
    const message = async () => {
        try { await openChat(friend.id) }
        catch (failure) { setChatError(failure?.data?.message || 'Could not open chat') }
    }


    return (

        <>
            <UserNavbar/>

            <main className='min-h-screen pt-24 px-4 bg-gray-50'>
                {isLoading && <p>Loading friend...</p>}
                {error && <p role="alert">Could not load friend.</p>}
                {!isLoading && !error && !friend && <p>This user is not in your friends list.</p>}
                {friend && <div className='bg-white flex flex-col gap-4 items-center max-w-sm rounded-2xl shadow-lg p-6'>
                    <img className='h-36 w-36 rounded-full' src={avatarUrl(friend.avatar_key)} alt="" />
                    <div className='font-medium text-xl'>{friend.full_name}</div>
                    <Link to={`/user/${friend.id}`} className='text-blue-700'>View profile</Link>
                    <button type="button" disabled={openingChat} onClick={message} className="text-blue-700">Message</button>
                    {chatError && <p role="alert">{chatError}</p>}
                </div>}
            </main>
        </>
    )
}
