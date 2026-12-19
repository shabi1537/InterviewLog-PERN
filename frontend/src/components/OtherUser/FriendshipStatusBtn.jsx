import React from 'react'

export const FriendshipStatusBtn = ({label, handleClick, loading, icon ='', btnColor = ''}) => {
    return (
        <button
            onClick={handleClick}
            disabled={loading}
            className={`flex justify-center items-center gap-2 mb-4
                                    ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-400'}
                                    py-1 px-7 rounded-3xl text-white font-medium transition`}
        >
            {loading ? (
                <>
                    <span className="w-4 h-4 mx-4 my-1 border-2 border-white border-t-transparent rounded-full animate-spin" />

                </>
            ) : (
                <>
                    <span>{label}</span>
                    {icon}
                </>
            )}
        </button>
    )
}
