import React from "react";
import heroImage from "../../assets/logos/boyThinking.png";

export const HeroSection = () => {
  return (
    <section className="w-full max-w-screen bg-zinc-800 pt-25 pb-11 gap-2 md:gap-36 px-6 md:px-20 flex flex-col md:flex-row items-center justify-between">
      {/* Left Text Section */}
      <div className="md:w-1/2 tracking-wider mb-10 md:mb-0">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-snug">
          Real Stories <br /> Real Resumes <br />{" "}
          <span className="text-blue-500">Real Success...</span>
        </h1>
        <p className="text-white text-lg">
          Dive into authentic interview experiences and resumes that actually
          helped candidates get hired. Learn how they prepared,
          and how you can crack it too.
        </p>
      </div>

      {/* Right Image Section */}
      <div className="md:w-1/2 flex justify-center">
        <img
          src={heroImage}
          alt="Person thinking about interviews"
          className="max-w-full h-auto md:h-[360px] object-contain"
        />
      </div>
    </section>
  );
};


