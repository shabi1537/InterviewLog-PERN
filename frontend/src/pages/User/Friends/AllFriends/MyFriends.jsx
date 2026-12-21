import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserNavbar } from '../../../../components/UserNavbar/UserNavbar'
import { useGetMyFriendsQuery, useUnfriendMutation } from '../../../../services/friendshipApi'
import { useOpenChat } from '../../../../hooks/useOpenChat'
import { avatarUrl } from '../../../../utils/avatar'

export const MyFriends = () => {
    const { data, isLoading, error } = useGetMyFriendsQuery()
    const [unfriend, { isLoading: removing }] = useUnfriendMutation()
    const [busyId, setBusyId] = useState(null)
    const [actionError, setActionError] = useState('')
    const { openChat, openingChat } = useOpenChat()
    const message = async id => {
        setActionError('')
        try { await openChat(id) }
        catch (error) { setActionError(error?.data?.message || 'Could not open chat') }
    }
    const remove = async (id) => {
        setBusyId(id)
        setActionError('')
        try { await unfriend(id).unwrap() }
        catch (error) { setActionError(error?.data?.message || 'Could not remove friend') }
        finally { setBusyId(null) }
    }
    return <>
        <UserNavbar />
        <main className="min-h-screen bg-gray-50 pt-28 px-4">
            <div className="max-w-5xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Friends</h1>
                {isLoading && <p>Loading friends...</p>}
                {error && <p role="alert">Could not load friends.</p>}
                {actionError && <p role="alert">{actionError}</p>}
                {!isLoading && !error && data?.data?.length === 0 && <p>No friends yet.</p>}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                    {data?.data?.map(user => <div key={user.id} className="bg-white p-5 rounded-xl shadow-md flex items-center justify-between">
                        <Link to={`/user/${user.id}`} className="flex items-center gap-4">
                            <img src={avatarUrl(user.avatar_key)} alt="" className="h-14 w-14 rounded-full" />
                            <span>{user.full_name}</span>
                        </Link>
                        <button type="button" disabled={openingChat} onClick={() => message(user.id)} className="text-blue-700 disabled:opacity-50">Message</button>
                        <button type="button" disabled={removing} onClick={() => remove(user.id)} className="text-blue-700 disabled:opacity-50">
                            {busyId === user.id ? 'Removing...' : 'Unfriend'}
                        </button>
                    </div>)}
                </div>
            </div>
        </main>
    </>
}

