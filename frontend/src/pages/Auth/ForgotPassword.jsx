import React, { useState } from "react";
import { Logo } from "../../components/Navbar/Logo";
import { Buttons } from "../../components/Navbar/Buttons";
import { NavLink } from "react-router-dom";
import { useForgotPasswordMutation } from "../../services/authApi";

export const ForgotPassword = () => {

  const [form, setForm] = useState({ email: "",});
  const [requestReset, { isLoading }] = useForgotPasswordMutation();
  const [feedback, setFeedback] = useState({ message: '', error: false });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    try {
      await requestReset({ email: form.email.trim().toLowerCase() }).unwrap();
      setFeedback({ message: 'If an account exists, a reset link has been sent.', error: false });
    } catch {
      setFeedback({ message: 'Request could not be completed. Please try again later.', error: true });
    }
  };

  return (
    <>
      {/* Header */}
      <div className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0 z-50 ">
        <Logo />
        <nav className="flex items-center gap-2 tracking-wide mr-3">
          <Buttons text="Home" to="/" />
          <Buttons text="Sign Up" to="/signup" />
        </nav>
      </div>

      {/* Login Form */}
      <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
        <div className="bg-white shadow-lg rounded-xl w-full max-w-md py-12 px-6 border border-gray-100">
          <h2 className="text-2xl font-bold text-center mb-8">
            Forgot Password?
          </h2>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6">
            {/* Email */}
            <div>
              <label className="block mb-1 text-sm font-medium" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="you@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {feedback.message && (
              <p role="status" className={feedback.error ? 'text-red-600' : 'text-green-600'}>
                {feedback.message}
              </p>
            )}

            

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="bg-blue-500 text-white py-2 mt-2 rounded-xl hover:bg-blue-600 transition font-medium shadow-md"
            >
              {isLoading ? 'Sending...' : 'Reset Password'}
            </button>
          </form>

          <div className="text-center text-1xl text-gray-700 mt-7 ">
            Back to Login
            <NavLink to="/login" className="text-red-600 pl-2 hover:underline">
              Log In
            </NavLink>
          </div>
        </div>
      </div>
    </>
  );
};
