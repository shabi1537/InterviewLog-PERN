import React from "react";

export const AccountCreationEmailSent = () => {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white max-w-2xl w-full rounded-2xl shadow-lg p-8 text-center">

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <svg
            className="w-30 h-30 text-blue-500"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5H4.5A2.25 2.25 0 002.25 6.75m19.5 0l-7.72 5.148a2.25 2.25 0 01-2.56 0L2.25 6.75"
            />
          </svg>
        </div>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          Check your email 
        </h2>

        {/* Message */}
        <p className="text-gray-600 text-sm mb-4">
          We’ve sent a verification link to your email address.
          Please click the link to activate your account.
        </p>

        <p className="text-gray-500 text-xs mb-6">
          If you don’t see the email, check your spam or junk folder.
        </p>

        {/* Help text */}
        <div className="text-xs text-gray-400">
          Didn’t receive the email?  
          <span className="text-blue-500 cursor-pointer hover:underline ml-1">
            Resend verification
          </span>
        </div>
      </div>
    </main>
  );
};
