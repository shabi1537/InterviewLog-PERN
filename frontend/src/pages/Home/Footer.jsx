import React from 'react'
import { Link } from 'react-router-dom'
import { FaLongArrowAltRight, FaGithub } from 'react-icons/fa'

export const Footer = () => <footer>
  <div className="flex flex-wrap items-center justify-between gap-4 w-full px-6 md:px-12 py-8 tracking-wider font-semibold bg-white">
    <Link to="/contact-us" className="text-3xl md:text-4xl border-b-2 font-script border-yellow-200">Contact Us</Link>
    <Link to="/contact-us" aria-label="Contact Us"><FaLongArrowAltRight className="bg-yellow-200 rounded-full text-5xl p-3" /></Link>
  </div>
  <div className="flex flex-col md:flex-row items-start justify-between gap-8 w-full px-6 md:px-12 py-10 text-white bg-black">
    <p>© {new Date().getFullYear()} InterviewLog<br />Built to share real experiences</p>
    <div><p className="font-semibold">India</p><p className="pt-3">New Delhi<br />+91 8696237728</p></div>
    <div><p className="font-semibold">Follow us</p>
      <a href="https://github.com/shabi1537" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="inline-block text-2xl pt-3"><FaGithub /></a>
    </div>
  </div>
</footer>
