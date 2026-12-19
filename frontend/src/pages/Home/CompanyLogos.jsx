// import React from "react";

// import amazonLogo from "../assets/companies/amazon.png";
// import googleLogo from "../assets/companies/google.png";
// import microsoftLogo from "../assets/companies/microsoft.png";
// import metaLogo from "../assets/companies/meta.png";


// // Example company data (you can replace logos with your real images)
// const companies = [
//   {
//     name: "Amazon",
//     logo: amazonLogo,
//     link: "/company/amazon",
//   },
//   {
//     name: "Google",
//     logo: googleLogo,
//     link: "/company/google",
//   },
//   {
//     name: "Microsoft",
//     logo: microsoftLogo,
//     link: "/company/microsoft",
//   },
//   {
//     name: "Meta",
//     logo: metaLogo,
//     link: "/company/meta",
//   },
//   {
//     name: "Meta",
//     logo: metaLogo,
//     link: "/company/meta",
//   },
//   {
//     name: "Meta",
//     logo: metaLogo,
//     link: "/company/meta",
//   },
//   {
//     name: "Meta",
//     logo: metaLogo,
//     link: "/company/meta",
//   },
//   {
//     name: "Meta",
//     logo: metaLogo,
//     link: "/company/meta",
//   },
//   // Add more...
// ];

// const CompanyLogos = () => {
//   return (
//     <section className="py-15 px-6 md:px-20 bg-gray-50">
//       {/* <h2 className="text-xl md:text-2xl font-semibold text-center mb-10 tracking-wide">
//         Explore Interview Experiences by Company
//       </h2> */}

//       <h2 className="text-xl md:text-2xl lg:text-2xl font-semibold text-center mb-10 tracking-wide">
//   Explore Interview Experiences by Company
// </h2>


//    <div className="relative group">
//   <a
//     href={company.link}
//     className="flex items-center justify-center p-4 sm:p-6 md:p-8 bg-white shadow hover:shadow-md transition rounded-md"
//     title={company.name}
//   >
//     <img
//       src={company.logo}
//       alt={`${company.name} logo`}
//       className="h-20 object-contain"
//     />
//   </a>
//   <span className="absolute bottom-full mb-2 text-sm bg-black text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition duration-300 whitespace-nowrap z-10">
//     {company.name}
//   </span>
// </div>

//     </section>
//   );
// };

// export default CompanyLogos;

import React from "react";

import amazonLogo from "../../assets/companies/amazon.png";
import googleLogo from "../../assets/companies/google.png";
import microsoftLogo from "../../assets/companies/microsoft.png";
import metaLogo from "../../assets/companies/meta.png";
import infosysLogo from '../../assets/companies/infosys.png'
import zsLogo from '../../assets/companies/zs.png'
import accentureLogo from '../../assets/companies/accenture.png'
import cognizantLogo from '../../assets/companies/cognizant.png'
import { NavLink } from "react-router-dom";

// Company data
const companies = [
  {
    name: "Amazon",
    logo: amazonLogo,
    link: "/company/amazon",
  },
  {
    name: "Google",
    logo: googleLogo,
    link: "/company/google",
  },
  {
    name: "Microsoft",
    logo: microsoftLogo,
    link: "/company/microsoft",
  },
  {
    name: "Meta",
    logo: metaLogo,
    link: "/company/meta",
  },
  {
    name: "ZS",
    logo: zsLogo,
    link: "/company/zs",
  },
  {
    name: "Accenture",
    logo: accentureLogo,
    link: "/company/accenture",
  },
  {
    name: "Infosys",
    logo: infosysLogo,
    link: "/company/infosys",
  },
  {
    name: "Cognizant",
    logo: cognizantLogo,
    link: "/company/cognizant",
  },
];

export const CompanyLogos = () => {
  return (
    <section className="py-14 px-6 md:px-20 bg-gray-50">
      <h2 className="text-3xl font-semibold text-center mb-10 tracking-wide">
        Explore Interview Experiences of Top Compananies
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-8 sm:gap-10 md:gap-12 items-center justify-center">
        {companies.map((company) => (
          <div key={company.name} className="relative group">
            <div
              className="flex items-center justify-center p-4 sm:p-4 md:p-4 bg-white shadow hover:shadow-md transition rounded-md"
            >
              <img
                src={company.logo}
                alt={`${company.name} logo`}
                className="h-20 object-contain"
              />
            </div>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 text-sm bg-black text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition duration-300 whitespace-nowrap z-10">
              {company.name}
            </span>
          </div>
        ))}

        {/* More link */}
        <div className="relative group flex items-center justify-center">
          <div
            
            className="text-lg font-medium"
          >
            More...
          </div>
          
        </div>
      </div>
    </section>
  );
};


