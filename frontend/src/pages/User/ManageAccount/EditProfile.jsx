import React, { useState } from 'react';
import { useUpdateUserMutation } from '../../../services/userApi';
import { useNavigate, NavLink } from 'react-router-dom';
import { StyledSelect } from '../../../components/Signup/StyledSelect';
import { BallTriangleLoader } from '../../../components/Loader/BallTriangleLoader';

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

// Start/End years as strings
const startYears = Array.from({ length: 15 }, (_, i) => String(2015 + i));
const endYears = Array.from({ length: 15 }, (_, i) => String(2017 + i));
const branches = ["CSE", "ECE", "Mechanical", "Civil", "Electrical"];

export const EditProfile = () => {
    const [form, setForm] = useState({
        fullName: '',
        startYear: '',
        endYear: '',
        branch: '',
        avatarKey: '',
    });

    const navigate = useNavigate();
    const [updateUser, { isLoading, isError, error }] = useUpdateUserMutation();

    // Generic input handler
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
    };

    // StyledSelect change handler
    const handleSelectChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
    };

    const handleAvatarSelect = (avatar) => {
        setForm({ ...form, avatarKey: avatar });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = {
            full_name: form.fullName,
            start_date: form.startYear,
            end_date: form.endYear,
            branch: form.branch,
            avatar_key: form.avatarKey,

        }

        try {
            await updateUser(payload).unwrap();
            navigate('/profile');
        } catch (err) {
            console.warn('Profile update failed', err?.status);
        }
    };

    if(isLoading){
        return <BallTriangleLoader/>
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-24 px-4 tracking-wider">
            <div className="bg-white shadow-lg rounded-xl w-full max-w-2xl p-8 border border-gray-100">
                <h2 className="text-2xl font-bold text-center mb-8">Edit Your Profile</h2>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                        <label className="block mb-1 text-sm font-medium">Full Name</label>
                        <input
                            type="text"
                            placeholder="Shabi Abdullah"
                            name="fullName"
                            value={form.fullName}
                            onChange={handleInputChange}
                            
                            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm"
                        />
                    </div>  

                    {/* Start Year */}
                    <div>
                        <label className="block mb-1 text-sm font-medium">Start Year</label>
                        <StyledSelect
                            name="startYear"
                            value={form.startYear}
                            options={startYears}
                            onChange={handleSelectChange}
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
                            onChange={handleSelectChange}
                            placeholder="Select End Year"
                        />
                    </div>

                    {/* Branch */}
                    <div>
                        <label className="block mb-1 text-sm font-medium">Branch</label>
                        <StyledSelect
                            name="branch"
                            value={form.branch}
                            options={branches}
                            onChange={handleSelectChange}
                            placeholder="Select Branch"
                        />
                    </div>

                    {/* Avatar Selection */}
                    <div className="md:col-span-2">
                        <label className="block mb-1 text-sm font-medium">Choose Avatar (Optional)</label>
                        <div className="flex gap-4 mt-2 flex-wrap">
                            {presetAvatars.map((avatar) => (
                                <img
                                    key={avatar}
                                    src={`/avatars/${avatar}`}
                                    alt={avatar}
                                    className={`h-16 w-16 object-cover rounded-full cursor-pointer border-2 ${form.avatarKey === avatar ? 'border-blue-800' : 'border-gray-400'
                                        }`}
                                    onClick={() => handleAvatarSelect(avatar)}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="md:col-span-2 flex justify-end items-center gap-5">
                        <NavLink
                            to="/profile"
                            disabled={isLoading}
                            className="bg-gray-400 text-white px-3 py-2 mt-7 rounded-xl hover:bg-blue-600 transition font-medium shadow-md"
                        >
                            Back
                        </NavLink>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-blue-500 cursor-pointer text-white px-3 py-2 mt-7 rounded-xl hover:bg-blue-600 transition font-medium shadow-md"
                        >
                            {isLoading ? 'Updating...' : 'Update'}
                        </button>
                    </div>

                </form>
            </div>


        </div>
    );
};
