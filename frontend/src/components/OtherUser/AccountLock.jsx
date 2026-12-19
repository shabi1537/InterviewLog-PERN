import React from 'react'

export const AccountLock = () => {
    return (
            <div className="max-w-md w-full px-8 py-16 text-center">

                {/* Lock Icon */}
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 flex items-center justify-center rounded-full bg-slate-100 shadow-inner">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-10 w-10 text-slate-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16.5 10.5V7.5a4.5 4.5 0 00-9 0v3m-.75 0h10.5a1.5 1.5 0 011.5 1.5v7.5a1.5 1.5 0 01-1.5 1.5H6.75a1.5 1.5 0 01-1.5-1.5v-7.5a1.5 1.5 0 011.5-1.5z"
                            />
                        </svg>
                    </div>
                </div>

                {/* Title */}
                <h2 className="text-xl font-semibold text-slate-800 mb-2">
                    This Account is Private
                </h2>

                {/* Description */}
                <p className="text-sm text-slate-600 leading-relaxed">
                    You don’t have permission to view this content.
                    Follow this account.
                </p>

                {/* Divider */}
                <div className="my-6 h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent" />

                

            </div>
     

    )
}
