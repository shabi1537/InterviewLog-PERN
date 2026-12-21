import React from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { GuestNavbar } from '../../components/Navbar/GuestNavbar/GuestNavbar'
import { UserNavbar } from '../../components/UserNavbar/UserNavbar'

export default function ContactUs() {
  const isAuthenticated = useSelector(state => state.auth.isAuthenticated)
  return <>
    {isAuthenticated ? <UserNavbar /> : <GuestNavbar />}
    <main className="min-h-screen bg-gray-50 pt-28 px-4">
      <section className="max-w-xl mx-auto rounded-xl bg-white shadow p-8">
        <h1 className="text-2xl font-bold mb-5">Contact Us</h1>
        <p className="mb-4">InterviewLog is based in New Delhi, India.</p>
        <p className="mb-5">Phone: <a className="text-blue-700 underline" href="tel:+918696237728">+91 8696237728</a></p>
        <Link className="text-blue-700 underline" to="/">Back to Home</Link>
      </section>
    </main>
  </>
}
