import React from "react";
import { RxCross1 } from "react-icons/rx";
import { useNavigate } from "react-router-dom";
import { useGetMyFriendsQuery } from "../../../services/friendshipApi";
import { useOpenChat } from '../../../hooks/useOpenChat';
import { avatarUrl } from '../../../utils/avatar';

export const FriendsModal = ({ close }) => {

    const navigate = useNavigate()
    const { openChat, openingChat } = useOpenChat()
    const [chatError, setChatError] = React.useState('')
    const [search, setSearch] = React.useState('')
    const message = async id => {
        setChatError('')
        try { await openChat(id); close() }
        catch (failure) { setChatError(failure?.data?.message || 'Could not open chat') }
    }

    const { data: friendsData, error, isLoading, isFetching } = useGetMyFriendsQuery(undefined, {
        refetchOnMountOrArgChange: true
    })
    const friends = friendsData?.data ?? []
    const visibleFriends = friends.filter(friend => friend.full_name?.toLowerCase().includes(search.trim().toLowerCase()))

    return (
        <>
            {/* BACKDROP */}
            <div onClick={close} className="fixed inset-0 bg-black/70 z-[80] flex items-center justify-center">

                {/* MODAL WRAPPER */}
                <div
                    onClick={e => e.stopPropagation()}
                    role="dialog" aria-modal="true" aria-label="Friends"
                    className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl animate-scaleIn overflow-hidden z-[90]">


                    <div>

                        {/* HEADER */}
                        <div className="relative flex items-center justify-center py-3">
                            <h2 className="text-lg font-semibold">Friends</h2>

                            {/* CLOSE ICON */}
                            <button
                                type="button" aria-label="Close friends"
                                onClick={close}
                                className="absolute right-2 top-3 p-2 cursor-pointer rounded-full hover:bg-gray-100 transition"
                            >
                                <RxCross1 className="text-lg text-gray-700" />
                            </button>
                        </div>

                        {/* SEARCH BAR */}
                        <div className="p-3">
                            <input
                                type="text"
                                aria-label="Search friends"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder="Search friends..."
                                className="w-full px-3 py-2 bg-gray-200 text-sm rounded-xl focus:outline-none focus:bg-gray-100"
                            />
                        </div>

                        {/* FRIENDS LIST */}
                        {(isLoading || isFetching) && <p>Loading friends...</p>}
                        {error && <p role="alert">Could not load friends.</p>}
                        {chatError && <p role="alert">{chatError}</p>}
                        <div className="max-h-82 overflow-y-auto px-2">
                            {!isLoading && !error && visibleFriends.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center gap-4 py-8">

                                    {/* ICON / IMAGE */}

                                    <img
                                        src={`/other/friendsModal.png`}
                                        className='h-22 w-22 flex flex-center justify-center'
                                    />

                                    {/* TITLE */}
                                    <h3 className="text-lg font-semibold text-gray-700">
                                        {search ? 'No matching friends' : 'No Friends'}
                                    </h3>


                                </div>
                            ) : (visibleFriends.map((item) => (
                                <div
                                    key={item.id}
                                    className="group flex items-center justify-between gap-3 px-3 py-3 rounded-xl hover:bg-gray-100 transition"
                                >
                                    {/* LEFT: AVATAR + INFO */}
                                    <button type="button" onClick={() => { close(); navigate(`/user/${item.id}`) }}
                                        className="flex items-center gap-3 text-left">
                                        <img
                                            src={avatarUrl(item?.avatar_key)}
                                        alt={item.full_name}
                                            className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-200 group-hover:ring-indigo-400 transition"
                                        />

                                        <div className="flex flex-col leading-tight">
                                            <span className="text-sm font-semibold text-gray-800">
                                                {item?.full_name}
                                            </span>
                                            <span className="text-xs text-gray-500">
                                                {item?.branch}
                                            </span>
                                        </div>
                                    </button>

                                    {/* RIGHT: ACTION */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); message(item.id) }}
                                        disabled={openingChat}
                                        className="px-4 py-1.5 cursor-pointer text-sm font-medium text-white rounded-full bg-indigo-500 hover:bg-indigo-400 active:scale-95 transition"
                                    >
                                        Message
                                    </button>
                                </div>
                            )))}
                        </div>



                    </div>

                </div>
            </div>
        </>
    );
}
