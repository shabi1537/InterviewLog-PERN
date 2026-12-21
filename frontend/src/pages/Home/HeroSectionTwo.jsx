import React from "react";

export const HeroSectionTwo = () => {
  return (
    <section className="py-16 bg-stone-200 tracking-wide">
      <div className="max-w-5xl mx-auto text-center mb-12">
        <h2 className="text-3xl font-semibold text-gray-800">
          We’re with you from first resume to final offer
        </h2>
      </div>

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-7 md:12 ">
        {/* Security & Trust */}
        <div className="flex flex-col items-center p-6  bg-stone-100 rounded-xl shadow-md">
          <div className="bg-indigo-100 p-4 rounded-full mb-4">
            {/* Replace with a lock or shield icon */}
            <svg
              className="w-8 h-8 text-indigo-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 11c0 .667 0 1-.5 1s-.5-.333-.5-1 .5-1 .5-1 .5.333.5 1z M4 11a8 8 0 0116 0v2a8 8 0 01-16 0v-2z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-medium mb-2">Secure Your Prep</h3>
          <p className="text-gray-600 text-sm">
            Manage your own interview reports and choose whether to attach a resume.
            Resume access follows the interview visibility rules.
          </p>
        </div>

        {/* Insight & Tracking */}
        <div className="flex flex-col items-center p-6 bg-stone-100 rounded-xl shadow-md">
          <div className="bg-indigo-100 p-4 rounded-full mb-4">
            {/* Replace with a magnifying glass icon */}
            <svg
              className="w-8 h-8 text-indigo-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 113.5 7.5a7.5 7.5 0 0113.15 9.15z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-medium mb-2">Track Your Progress</h3>
          <p className="text-gray-600 text-sm">
            Track pending, approved and rejected interview reports on your profile.
            Browse approved experiences from your college.
          </p>
        </div>

        {/* Community & Collaboration */}
        <div className="flex flex-col items-center p-6 bg-stone-100 rounded-xl shadow-md">
          <div className="bg-indigo-100 p-4 rounded-full mb-4">
            {/* Replace with two speech bubbles icon */}
            <svg
              className="w-8 h-8 text-indigo-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 8h10M7 12h7m-7 4h4m-5-8a7 7 0 11-2 13H4l-2 2v-2a7 7 0 017-15z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-medium mb-2">Share & Collaborate</h3>
          <p className="text-gray-600 text-sm">
            Connect with students at your college and message accepted friends.
          </p>
        </div>
      </div>
    </section>
  );
};
