import React from "react";
import { useNavigate } from "react-router-dom";
import { useGetFriendshipStatusQuery } from "../../services/friendshipApi";

export const PeopleCard = ({ user, onClick, loading }) => {

    //hooks
    const navigate = useNavigate()
    const { data: statusData, isLoading: statusLoading, isError: statusError } = useGetFriendshipStatusQuery(user.id)
    const status = statusData?.data


    return (
        <div className="bg-white p-5 rounded-xl shadow-md border border-gray-100 flex justify-between items-center">
            {/* Left: Avatar + Name + Role */}
            <div className="flex items-center gap-4">
                <img
                    src={`/avatars/${user.avatar_key || "default.png"}`}
                    alt={user.full_name}
                    onClick={() => navigate(`/user/${user.id}`)}
                    className="h-16 w-16 rounded-full object-cover border border-gray-300"
                />
                <div className="flex flex-col">
                    <div
                        onClick={() => navigate(`/user/${user.id}`)}
                        className="text-lg font-semibold cursor-pointer text-gray-900 hover:text-gray-700 trasition "
                    >
                        {user.full_name}
                    </div>
                    <span className="text-xs text-gray-500">{user.branch}</span>
                </div>
            </div>

            {/* Right: Add Friend Button */}
            {/* <button
                onClick={handleAddFriend}
                className="bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-full hover:bg-blue-400 transition-colors duration-200"
            >
                Add Friend
            </button> */}

            <button
                onClick={onClick}
                disabled={loading || statusLoading || statusError || status !== 'NO_RELATION'}
                className={`flex justify-center items-center gap-2 mb-4
                                    ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-400'}
                                    py-1 px-7 rounded-3xl text-white font-medium transition`}
            >
                {loading ? (
                    <>
                        <span className="w-4 h-4 mx-4 my-1 border-2 border-red border-t-transparent rounded-full animate-spin" />

                    </>
                ) : (
                    <>
                        <span>{statusError ? 'Unavailable' : status === 'PENDING' ? 'Pending' : status === 'BLOCKED' ? 'Blocked' : status === 'ACCEPTED' ? 'Friends' : 'Add'}</span>
                        
                    </>
                )}
            </button>
        </div>
    );
};
