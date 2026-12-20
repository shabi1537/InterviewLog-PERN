import React, { useState } from "react";
import { Logo } from "../../components/Navbar/Logo";
import { Buttons } from "../../components/Navbar/Buttons";
import { NavLink, useNavigate } from "react-router-dom";
import {
  startYears,
  endYears,
  branches,
  specializations,
} from "../../constants/formOptions";
import { useSignupMutation } from "../../services/authApi";
import { StyledSelect } from "../../components/Signup/StyledSelect";
import { GuestNavbar } from "../../components/Navbar/GuestNavbar/GuestNavbar";

// Preset avatars
const presetAvatars = [
  "avatar_1.png",
  "avatar_2.png",
  "avatar_3.png",
  "avatar_4.png",
  "avatar_5.png",
  "avatar_6.png",
  "avatar_7.png",
];



export const SignUp = () => {

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    collegeName: "",
    startYear: "",
    endYear: "",
    specialization: "",
    branch: "",
    avatarKey: "", 
  });

  const [signup, { isLoading }] = useSignupMutation()
  const [submitError, setSubmitError] = useState("")
  const navigate = useNavigate()

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleAvatarSelect = (avatar) => {
    setForm({ ...form, avatarKey: avatar });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();
    if (isLoading) return;
    setSubmitError("");

    // 1. Validate passwords
    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    const payload = {
      full_name: form.fullName,
      email: form.email,
      password: form.password,
      confirm_password: form.confirmPassword, 
      college_name: form.collegeName,        
      start_date: form.startYear, 
      end_date: form.endYear,    
      branch: form.branch,
      stream: form.specialization,
      avatar_type: "PRESET",
      avatar_key: form.avatarKey || "default",
    };



    try {
      // 2. Call signup mutation
      await signup(payload).unwrap(); // unwrap throws error if failed

      // 3. Success -> show message and redirect to login page
      navigate("/verification-link-sent", { state: { email: form.email.trim().toLowerCase() } });
    } 
    catch (err) {
      // 4. Handle backend errors
      setSubmitError(err?.data?.message || "Signup failed. Please try again.");
    }
  };





  return (
    <>
      {/* <div className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0 z-50">
        <Logo />
        <nav className="flex items-center gap-2 tracking-wide mr-3">
          <Buttons text="Home" to="/" />
          <Buttons text="Log In" to="/login" />
        </nav>
      </div> */}

      <GuestNavbar/>

      <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
        <div className="bg-white shadow-lg rounded-xl w-full max-w-2xl p-8 border border-gray-100">
          <h2 className="text-2xl font-bold text-center mb-8">
            Create Your Account
          </h2>
          {submitError && <p role="alert" className="text-red-600 text-sm mb-4">{submitError} If you already signed up, use resend verification below.</p>}

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {/* Full Name */}
            <div>
              <label className="block mb-1 text-sm font-medium">
                Full Name
              </label>
              <input
                type="text"
                placeholder="Shabi Abdullah"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block mb-1 text-sm font-medium">Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block mb-1 text-sm font-medium">Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block mb-1 text-sm font-medium">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* College Name */}
            <div>
              <label className="block mb-1 text-sm font-medium">
                College Name
              </label>
              <input
                type="text"
                name="collegeName"
                value={form.collegeName}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Start Year */}
            <div>
              <label className="block mb-1 text-sm font-medium">
                Start Year
              </label>
              <StyledSelect
                name="startYear"
                value={form.startYear}
                options={startYears}
                onChange={handleChange}
                placeholder="Select Start Year"
              />
            </div>

            {/* End Year */}
            <div>
              <label className="block mb-1 text-sm font-medium">End Year</label>
              <StyledSelect
                name="endYear"
                value={form.endYear}
                options={endYears}
                onChange={handleChange}
                placeholder="Select End Year"
              />
            </div>

            {/* Specialization */}
            <div>
              <label className="block mb-1 text-sm font-medium">
                Specialization
              </label>
              <StyledSelect
                name="specialization"
                value={form.specialization}
                options={specializations}
                onChange={handleChange}
                placeholder="Select Specialization"
              />
            </div>

            {/* Branch */}
            <div>
              <label className="block mb-1 text-sm font-medium">Branch</label>
              <StyledSelect
                name="branch"
                value={form.branch}
                options={branches}
                onChange={handleChange}
                placeholder="Select Branch"
              />
            </div>

            {/* Avatar Selection */}
            <div className="md:col-span-2">
              <label className="block mb-1 text-sm font-medium">
                Choose Avatar (Optional)
              </label>
              <div className="flex gap-4 mt-2 flex-wrap">
                {presetAvatars.map((avatar) => (
                  <img
                    key={avatar}
                    src={`/avatars/${avatar}`}
                    alt={avatar}
                    className={`h-16 w-16 object-cover rounded-full cursor-pointer border-2 ${form.avatarKey === avatar
                      ? "border-blue-800"
                      : "border-gray-400"
                      }`}
                    onClick={() => handleAvatarSelect(avatar)}
                  />
                ))}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="md:col-span-2 bg-blue-500 text-white py-2 mt-7 rounded-xl hover:bg-blue-600 transition font-medium shadow-md"
            >
              {isLoading ? "Sending verification..." : "Sign Up"}
            </button>
          </form>
        </div>

        <div className="text-center text-1xl text-gray-700 mt-7 mb-15">
          Already have an account?
          <NavLink to="/login" className="text-red-600 pl-2 hover:underline">
            Login
          </NavLink>
          <NavLink to="/verification-link-sent" className="text-blue-600 pl-2 hover:underline">Resend verification</NavLink>
        </div>
      </div>
    </>
  );
};
