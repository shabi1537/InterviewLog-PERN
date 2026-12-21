import React from "react";
import { NavLink } from "react-router-dom";

export const Buttons = ({ text, to, ariaLabel }) => {
  return (
    <NavLink
      to={to}
      aria-label={ariaLabel}
      className='rounded-lg transition cursor-pointer
         hover:bg-gray-200 hover:shadow-md p-1 '
    >
      <img
        className="h-7 w-7" src={`${text}`} alt="" />
    </NavLink>
  );
};
45



