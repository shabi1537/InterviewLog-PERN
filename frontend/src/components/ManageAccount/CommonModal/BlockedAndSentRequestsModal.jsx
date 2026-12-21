import React, { useState } from 'react'
import { RxCross1 } from "react-icons/rx";
import { useNavigate } from 'react-router-dom';
import { useCancelSentFriendRequestMutation, useUnblockUserMutation } from '../../../services/friendshipApi'
import { avatarUrl } from '../../../utils/avatar'



export const BlockedAndSentRequestsModal = ({ label, closeModal, users, error, loading }) => {


    const navigate = useNavigate()

    const [cancel, { isLoading: cancelling }] = useCancelSentFriendRequestMutation()
    const [unblock, { isLoading: unblocking }] = useUnblockUserMutation()
    const [actionError, setActionError] = useState('')
    const [actionSuccess, setActionSuccess] = useState('')
    const run = async (action, id) => {
        setActionError('')
        setActionSuccess('')
        try {
            await action(id).unwrap()
            setActionSuccess(label === 'Blocked' ? 'Account unblocked.' : 'Request cancelled.')
        }
        catch (error) { setActionError(error?.data?.message || 'Action failed') }
    }

    return (
        <>
            {/* BACKDROP */}
            <div
                onClick={closeModal}
                className="fixed inset-0 bg-black/80 z-80 flex items-center justify-center"
            >
                {/* MODAL */}
                <div
                    onClick={(e) => e.stopPropagation()}
                    role="dialog" aria-modal="true" aria-label={label}
                    className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl animate-scaleIn overflow-hidden z-[90]"
                >
                    {/* HEADER */}
                    <div className="relative flex items-center justify-center py-3">
                        <h2 className="text-lg font-semibold">{label}</h2>

                        <button
                            type="button" aria-label={`Close ${label.toLowerCase()}`}
                            onClick={closeModal}
                            className="absolute right-2 top-3 p-2 rounded-full hover:bg-gray-100 transition"
                        >
                            <RxCross1 className="text-lg text-gray-700" />
                        </button>
                    </div>

                    {/* FRIENDS LIST / EMPTY STATE */}
                    {loading && <p>Loading...</p>}
                    {error && <p role="alert">Could not load {label.toLowerCase()}.</p>}
                    {actionError && <p role="alert">{actionError}</p>}
                    {actionSuccess && <p role="status">{actionSuccess}</p>}
                    <div className="max-h-92 overflow-y-auto px-4 py-6">

                        {!loading && !error && users.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center gap-4 py-10">

                                {/* ICON / IMAGE */}
                                {label === 'Blocked' ? (
                                    <img
                                        src={`/other/user.png`}
                                        className='h-22 w-22 flex flex-center justify-center' />) : (
                                    <img
                                        src={`/other/working.png`}
                                        className="w-22 h-22 flex items-center justify-center"
                                    />
                                )}



                                {/* TITLE */}
                                <h3 className="text-lg font-semibold text-gray-700">
                                    {label === 'Blocked'
                                        ? 'No Blocked Accounts'
                                        : 'No Sent Requests'}
                                </h3>

                                {/* SUB TEXT */}
                                <p className="text-sm text-gray-500 max-w-xs">
                                    {label === 'Blocked'
                                        ? "You haven't blocked anyone yet. Blocked users will appear here."
                                        : "You haven't sent any friend requests yet."}
                                </p>
                            </div>
                        ) : (
                            users.map((item) => {

                                const user = label === 'Blocked' ? item : item.receiver;
                                if (!user) return null;

                                return (
                                    <div
                                        key={user.id}
                                        className="flex items-center justify-between px-3 py-3 transition hover:bg-gray-50 rounded-xl"
                                    >
                                        <button type="button" onClick={() => { closeModal(); navigate(`/user/${user.id}`) }}
                                            className="flex items-center gap-3 text-left">
                                            <img
                                                src={avatarUrl(user.avatar_key)}
                                                alt={user.full_name}
                                                className="w-12 h-12 rounded-full object-cover"
                                            />
                                            <span
                                                className="text-sm font-medium text-gray-800"
                                            >
                                                {user.full_name}
                                            </span>
                                        </button>

                                        {label === 'Blocked' && (
                                            <button type="button"
                                                onClick={() => run(unblock, user.id)}
                                                disabled={unblocking || cancelling}
                                                className="py-1 shadow-md font-medium text-sm px-3 rounded-xl bg-gray-200 hover:bg-gray-300 transition"
                                            >
                                                Unblock
                                            </button>
                                        )}

                                        {label === 'Sent Requests' && (
                                            <button type="button"
                                                onClick={() => run(cancel, item.id)}
                                                disabled={unblocking || cancelling}
                                                className="py-1 font-medium shadow-md text-sm px-3 rounded-xl bg-gray-200 hover:bg-gray-300 transition"
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                </div>
            </div>
        </>
    );
};

