import React from "react";
import { Buttons } from "../../components/Navbar/Buttons";
import { Logo } from "../../components/Navbar/Logo";
import { HeroSection } from "./HeroSection";
import { CompanyLogos } from "./CompanyLogos";
import { HeroSectionTwo } from "./HeroSectionTwo";
import { Footer } from "./Footer";
import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { UserNavbar } from "../../components/UserNavbar/UserNavbar";
import { GuestNavbar } from "../../components/Navbar/GuestNavbar/GuestNavbar";

export const Home = () => {

  const isAuthenticated = useSelector(state => state.auth.isAuthenticated)

  return (
    <>

      {!isAuthenticated ?
        
        <GuestNavbar/>
        : <UserNavbar />
      }


      <HeroSection />
      <CompanyLogos />

      <div className="flex items-center justify-center tracking-wider p-10 bg-zinc-800">
        <p className="font-script text-4xl text-white mr-8">
          Wanna Share Your Experience</p>
          {isAuthenticated ?
          <NavLink to='/submit-experience' className={'bg-blue-600 text-1xl hover:bg-blue-500 transition text-white rounded-4xl p-4 pt-2 pb-2'}> Click Here</NavLink> : 
          <NavLink to='/login' className={'bg-blue-600 text-1xl hover:bg-blue-500 transition text-white rounded-4xl p-4 pt-2 pb-2'}> Log In</NavLink> }
        
      </div>

      <HeroSectionTwo />
      <Footer href='/contact-us' />

    </>
  );
};


