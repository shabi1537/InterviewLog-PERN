import React from 'react'
import { SidebarItem } from './SidebarItem'
import { useNavigate } from 'react-router-dom'

export const AsideBar = ({
    user, 
    isAsideBarOpen,
    setIsAsideBarOpen

}) => {
    const navigate = useNavigate()

    return (
        <aside
            className={`fixed top-0 right-0 h-full w-72 bg-white shadow-xl z-60 transform transition-transform duration-300 ${isAsideBarOpen ? "translate-x-0" : "translate-x-full"
                }`}
        >

            {/* Sidebar Header */}
            <div className="flex justify-between items-center px-5 py-5">
                <div className="flex items-center gap-3">
                    <img
                        src={`/avatars/${user?.avatar_key || "default.png"}`}
                        alt="User Avatar"
                        className="h-13 w-13 rounded-full object-cover border border-gray-300"
                    />

                    <span className="text-sm font-semibold text-gray-800">
                        {user.full_name}
                    </span>
                </div>

                <button
                    onClick={() => setIsAsideBarOpen(false)}
                    className="px-2 py-1 rounded hover:bg-gray-100"
                >
                    ✕
                </button>
            </div>


            {/* Sidebar Items */}
            <div className="flex flex-col px-5 py-4 gap-2 text-sm">
                <SidebarItem
                    label="Profile"
                    onClick={() => navigate("/profile")}
                />
                <SidebarItem
                    label="Find Peoples"
                    onClick={() => navigate("/find-peoples")}
                />
                {/* <SidebarItem
                    label="Deactivate Account"
                    danger
                    onClick={() => navigate("/deactivate-account")}
                />
                <SidebarItem
                    label="Delete Account"
                    danger
                    onClick={() => setIsDeleteAccountModalOpen(true)}
                /> */}
                <SidebarItem
                    label='Manage Account'
                    onClick={() => navigate('/manage-account')}
                />
                <SidebarItem
                    label="Logout"
                    danger
                    onClick={() => setIsLogoutModalOpen(prev => !prev)}
                />
            </div>
        </aside>
    )
}
