import React from 'react'
import logo from "../../assets/logos/logo3.png";

export const Logo = () => {
  return (
    <div className="flex items-center">
        
        <img
          src={logo}
          alt="InterviewLog Logo"
          className="h-10 md:h-12 ml-2 object-contain"
        />
      </div>
  )
}
