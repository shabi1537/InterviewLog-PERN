import React from 'react'
import { NavLink } from 'react-router-dom'

export const Links = ({ text, to }) => {

    return (
        <NavLink
            to={to}
            className='rounded-lg transition cursor-pointer font-medium text-md
         hover:bg-gray-200 hover:shadow-md p-2 '
        >
            {text}
        </NavLink>
    )
}
