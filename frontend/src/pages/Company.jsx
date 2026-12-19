import React from "react";
import { SearchBar } from "../components/Navbar/SearchBar";
import { Buttons } from "../components/Navbar/Buttons";
import { Logo } from "../components/Navbar/Logo";

// Logos
import amazonLogo from "../assets/companies/amazon.png";
import googleLogo from "../assets/companies/google.png";
import microsoftLogo from "../assets/companies/microsoft.png";
import metaLogo from "../assets/companies/meta.png";
import infosysLogo from '../assets/companies/infosys.png'
import zsLogo from '../assets/companies/zs.png'
import accentureLogo from '../assets/companies/accenture.png'
import cognizantLogo from '../assets/companies/cognizant.png'

export const Company = () => {
  
  const companies = [
    {
      name: "Google",
      logo: googleLogo,
      description: "Tech leader uncovering new solutions.",
      founded: 1998,
      locations: "Mountain View, Sunnyvale, Bangalore",
    },
    {
      name: "Amazon",
      logo: amazonLogo,
      description: "E-commerce and cloud computing giant.",
      founded: 1994,
      locations: "Seattle, Mumbai, Singapore",
    },
    {
      name: "Microsoft",
      logo: microsoftLogo,
      description: "Empowering every person and organization on the planet.",
      founded: 1975,
      locations: "Redmond, Hyderabad, London",
    },
    {
      name: "Meta",
      logo: metaLogo,
      description: "Building technologies to help people connect and explore.",
      founded: 2004,
      locations: "Menlo Park, Dublin, Singapore",
    },
    {
      name: "Infosys",
      logo: infosysLogo,
      description: "Building technologies to help people connect and explore.",
      founded: 2004,
      locations: "Menlo Park, Dublin, Singapore",
    },
    {
      name: "ZS Associate",
      logo: zsLogo,
      description: "Building technologies to help people connect and explore.",
      founded: 2004,
      locations: "Menlo Park, Dublin, Singapore",
    },
    {
      name: "Cognizant",
      logo: cognizantLogo,
      description: "Building technologies to help people connect and explore.",
      founded: 2004,
      locations: "Menlo Park, Dublin, Singapore",
    },
    {
      name: "Accenture",
      logo: accentureLogo,
      description: "Building technologies to help people connect and explore.",
      founded: 2004,
      locations: "Menlo Park, Dublin, Singapore",
    },
  ];

  return (
    <div className="pt-20">
      {/* Header */}
      <header className="w-full bg-white shadow-md flex justify-between items-center h-19 fixed top-0 left-0 z-50">
        <Logo />
        <div>
          <SearchBar />
        </div>
        <div className="flex items-center gap-2 tracking-wide mr-3">
          <Buttons text="Home" to="/" />
          <Buttons text="Companies" to="/company" />
          <Buttons text="Sign Up" to="/signup" />
          <Buttons text="Log In" to="/login" />
        </div>
      </header>

      {/* Company Cards */}
      <div className="max-w-4xl mx-auto p-4 space-y-4 mt-6">
        {companies.map((company) => (
          <div
            key={company.name}
            className="flex flex-col sm:flex-row bg-white shadow-md rounded-lg overflow-hidden"
          >
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center justify-center p-4 bg-gray-50 sm:w-48">
              <img
                src={company.logo}
                alt={`${company.name} logo`}
                className="h-20 w-auto object-contain"
              />
            </div>

            {/* Details */}
            <div className="p-4 flex-1 space-y-2">
              <h3 className="text-xl font-semibold">{company.name}</h3>
              <p className="text-gray-600">{company.description}</p>
              <p className="text-gray-500 text-sm">
                Founded: {company.founded} • Locations: {company.locations}
              </p>
            </div>

            {/* Action Button */}
            <div className="p-4 flex items-center">
              <Buttons
                text="View Interviews"
                to={`/company/${company.name.toLowerCase()}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
