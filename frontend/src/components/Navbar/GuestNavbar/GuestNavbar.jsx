import React from 'react'
import { Logo } from '../Logo'
import { Buttons } from '../Buttons'
import { Links } from './Links'

export const GuestNavbar = () => {
    return (
        <header className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0">
            <Logo/>


            <nav className="flex items-center md:gap-3 gap-2 tracking-wide mr-3">
                <Links text="Home" to="/" />
                <Links text="Sign Up" to="/signup" />
                <Links text="Log In" to="/login" />
            </nav>
        </header>
        
    )
}


// <header className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0 z-50 ">
//   <Logo />

{/* <div>
        <SearchBar />
      </div> */}

// <nav className="flex items-center gap-2 tracking-wide mr-3">
//   <Buttons text="Home" to="/" />
{/* <Buttons text="Companies" to="/company"/> */ }
//     <Buttons text="Sign Up" to="/signup" />
//     <Buttons text="Log In" to="/login" />
//   </nav>
// </header> 