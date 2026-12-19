import React from "react";
import { NavLink } from "react-router-dom";
import { FaLongArrowAltRight } from "react-icons/fa";
import { FaGithub } from "react-icons/fa";
import { FaInstagram } from "react-icons/fa";
import { FaLinkedin } from "react-icons/fa";





export const Footer = ({ href }) => {

  const mapAdress = 'https://www.google.com/maps/place/New+Delhi,+Delhi/@28.527554,77.0438213,11z/data=!3m1!4b1!4m6!3m5!1s0x390cfd5b347eb62d:0x52c2b7494e204dce!8m2!3d28.6139298!4d77.2088282!16zL20vMGRsdjA?entry=ttu&g_ep=EgoyMDI1MDgyNC4wIKXMDSoASAFQAw%3D%3D'

  return (
    <>
      <div className="flex items-center justify-between w-full p-11 tracking-wider mt-2 mb-2 font-semibold bg-white">
        <div className="text-4xl ml-70 inline-block border-b-2 font-script border-yellow-200">
          <NavLink to={href}>Contact Us</NavLink>
        </div>
        <NavLink to={href}><FaLongArrowAltRight className="bg-yellow-200 rounded-full text-6xl py-5 px-0" /></NavLink>
      </div>

      <div className="flex items-start justify-between font-script tracking-wider w-full pl-12 pr-12 pt-10 pb-10 text-white bg-black">
        <div className="grid-cols-1">
          <div className="font-semibold">© 2025 InterviewLog<br/> Built to share real experiences</div>

        </div>
        <div className="grid-cols-1 pl-90">
          <div className="font-semibold">India</div>
          <div className="font-extralight pt-5">+91 8696237728<br/>New Delhi </div>
          <div className="font-extralight underline"><NavLink to={mapAdress}>See On Map</NavLink></div>
        </div>
        <div className="grid-cols-1">
          <div className="font-semibold">FOLLOW US</div>
          <div className="flex justify-between items-start text-2xl pt-5">
            <NavLink to ='https://github.com/shabi1537'><FaGithub /></NavLink>
            <NavLink to ='https://github.com/shabi1537'><FaLinkedin /></NavLink>
            <NavLink to ='https://github.com/shabi1537'><FaInstagram /></NavLink>
          </div>
        </div>
      </div>
    </>
  );
};
