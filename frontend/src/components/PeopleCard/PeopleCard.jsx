import React from "react";
import { NavLink } from "react-router-dom";

export const PeopleCard = ({ user , handleClick, text}) => {


  return (
    <div className="bg-white p-5 rounded-xl shadow-md border border-gray-100 flex justify-between items-center">
      {/* Left: Avatar + Name + Role */}
      <div className="flex items-center gap-4">
        <img
          src={`/avatars/${user.avatar_key || "default.png"}`}
          alt={user.full_name}
          className="h-16 w-16 rounded-full object-cover border border-gray-300"
        />
        <div className="flex flex-col">
          <NavLink
            to="#"
            className="text-lg font-semibold text-gray-900 hover:underline"
          >
            {user.full_name}
          </NavLink>
          <span className="text-xs text-gray-500">{user.degree}</span>
        </div>
      </div>

      {/* Right: Add Friend Button */}
      <button
        onClick={handleClick}
        className="bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-full hover:cursor-pointer hover:bg-blue-400 transition-colors duration-200"
      >
        {text}
      </button>
    </div>
  );
};
