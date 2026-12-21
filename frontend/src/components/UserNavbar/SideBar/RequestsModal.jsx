import React from 'react'
import { RxCross1 } from "react-icons/rx";

import { useNavigate } from 'react-router-dom';
import { useGetPendingFriendRequestsQuery, useAcceptFriendRequestMutation, useRejectFriendRequestMutation } from '../../../services/friendshipApi';
import { avatarUrl } from '../../../utils/avatar';


export const RequestsModal = ({ close }) => {

    const navigate = useNavigate()
    const [actionError, setActionError] = React.useState('')
    const [actionSuccess, setActionSuccess] = React.useState('')
    const [accept, { isLoading: accepting }] = useAcceptFriendRequestMutation()
    const [reject, { isLoading: rejecting }] = useRejectFriendRequestMutation()
    const run = async (action, id) => {
        setActionError('')
        setActionSuccess('')
        try {
            await action(id).unwrap()
            setActionSuccess(action === accept ? 'Request accepted.' : 'Request rejected.')
        }
        catch (error) { setActionError(error?.data?.message || 'Request action failed') }
    }

    //rtk
    const { data: pendingRequests, isLoading, isError } = useGetPendingFriendRequestsQuery(undefined, {
        refetchOnMountOrArgChange: true
    });

    return (
        <>
            {/* BACKDROP */}
            <div onClick={close} className="fixed inset-0 bg-black/70 z-[80] flex items-center justify-center" >

                {/* MODAL WRAPPER */}
                <div
                    onClick={e => e.stopPropagation()}
                    role="dialog" aria-modal="true" aria-label="Pending requests"
                    className="z-[90] relative w-full max-w-md bg-white rounded-2xl shadow-2xl animate-scaleIn overflow-hidden">

                    {/* HEADER */}
                    <div className="relative flex items-center justify-center py-3">
                        <h2 className="text-lg font-semibold">Requests</h2>

                        {/* CLOSE ICON */}
                        <button
                            type="button" aria-label="Close requests"
                            onClick={close}
                            className="absolute right-2 top-3 p-2 cursor-pointer rounded-full hover:bg-gray-100 transition"
                        >
                            <RxCross1 className="text-lg text-gray-700" />
                        </button>
                    </div>

                    {/* FRIENDS LIST */}
                    {isLoading && <p>Loading requests...</p>}
                    {isError && <p role="alert">Could not load requests.</p>}
                    {actionError && <p role="alert">{actionError}</p>}
                    {actionSuccess && <p role="status">{actionSuccess}</p>}
                    <div className="max-h-82 overflow-y-auto px-2">
                        {!isLoading && pendingRequests?.data?.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center gap-4 py-8">

                                {/* ICON / IMAGE */}

                                <img
                                    src={`/other/pendingReq.png`}
                                    className='h-22 w-22 flex flex-center justify-center'
                                />

                                {/* TITLE */}
                                <h3 className="text-lg font-semibold text-gray-700">
                                    No Pending Requests
                                </h3>


                            </div>
                        ) : (pendingRequests?.data.map((item) => (
                            <div
                                key={item.id}
                                className="group flex items-center justify-between gap-3 px-3 py-3 rounded-xl hover:bg-gray-100 transition"
                            >
                                {/* LEFT: AVATAR + INFO */}
                                <button type="button" onClick={() => { close(); navigate(`/user/${item.sender?.id}`) }}
                                    className="flex items-center gap-3 text-left">
                                    <img
                                        src={avatarUrl(item.sender?.avatar_key)}
                                        alt={item.sender?.full_name}
                                        className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-200 group-hover:ring-indigo-400 transition"
                                    />

                                    <div className="flex flex-col leading-tight">
                                        <span className="text-sm font-semibold text-gray-800">
                                            {item.sender?.full_name}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            {item.sender?.branch}
                                        </span>
                                    </div>
                                </button>

                                {/* RIGHT: ACTION */}
                                <button type="button"
                                    onClick={() => run(accept, item.id)}
                                    disabled={accepting || rejecting}
                                    className="px-4 py-1.5 cursor-pointer text-sm font-medium text-white rounded-full bg-indigo-500 hover:bg-indigo-400 active:scale-95 transition"
                                >
                                    Confirm
                                </button>
                                <button type="button" disabled={accepting || rejecting} onClick={() => run(reject, item.id)}>Reject</button>
                            </div>
                        )))}
                    </div>


                </div>
            </div>

        </>
    )
}
