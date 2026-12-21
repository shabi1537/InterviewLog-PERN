import React, { useEffect, useState } from "react";
import { Logo } from "../../components/Navbar/Logo";
import { Buttons } from "../../components/Navbar/Buttons";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useLoginMutation } from "../../services/authApi";
import { useSelector } from "react-redux";
import { GuestNavbar } from "../../components/Navbar/GuestNavbar/GuestNavbar";
import { SignupLoginPageLoader } from "../../components/Loader/SignupLoginPageLoader";



export const Login = () => {

  const [form, setForm] = useState({ email: "", password: "", });
  const [login, { isLoading, error, data }] = useLoginMutation()
  const navigate = useNavigate()
  const location = useLocation()

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Login submitted");

    try {
      // 2. Call login mutation
      await login(form).unwrap(); // unwrap throws error if failed

      // 3. Success → show message and redirect to profile page
      navigate("/profile");
    } catch (err) {
      // 4. Handle backend errors
      if (err?.data?.message) {
        // alert(err.data.message);
        console.warn('Login failed', err?.status)
      } else {
        console.warn('Login failed', err?.status)
      }
    }
  };

  
  const role = useSelector(state => state.auth.role)

  if(isLoading){  
    return <SignupLoginPageLoader/>
  }


  return (
    <>
      {/* Header */}
      {/* <div className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0 z-50 ">
        <Logo />
        <nav className="flex items-center gap-2 tracking-wide mr-3">
          <Buttons text="Home" to="/" />
          <Buttons text="Sign Up" to="/signup" />
        </nav>
      </div> */}

      <GuestNavbar/>

      {/* Login Form */}
      <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
        <div className="bg-white shadow-lg rounded-xl w-full max-w-md py-12 px-6 border border-gray-100">
          <h2 className="text-2xl font-bold text-center mb-8">
            Log In to Your Account  
          </h2>
          {location.state?.notice && <p role="status" className="text-green-700 mb-4">{location.state.notice}</p>}
          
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

            {/* Password */}
            <div>
              <label
                className="block mb-1 text-sm font-medium"
                htmlFor="password"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            <div className="text-right">
              <NavLink to='/forgot-password' className="text-sm text-red-600 hover:underline font-small transition">Forgot Password?</NavLink>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="bg-blue-500 text-white py-2 mt-2 rounded-xl hover:bg-blue-600 transition font-medium shadow-md"
            >
              Log In
            </button>
          </form>

          <div className="text-center text-1xl text-gray-700 mt-7 ">
            Dont' have an account?
            <NavLink to="/signup" className="text-red-600 pl-2 hover:underline">
              Signup
            </NavLink>
          </div>
        </div>
      </div>
    </>
  );
};



