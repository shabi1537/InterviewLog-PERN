import React, { useState } from "react";
import { Logo } from "../../components/Navbar/Logo";
import { Buttons } from "../../components/Navbar/Buttons";
import { NavLink, useNavigate } from "react-router-dom";
import { useLogoutMutation } from "../../services/authApi";
import { useSelector } from "react-redux";
import { LogoutModal } from "./SideBar/LogoutModal";
import { AsideBar } from "./SideBar/AsideBar";
import { SidebarItem } from "./SideBar/SidebarItem";
import { FriendsModal } from "../ProfilePage/Friends/FriendsModal";
import { RequestsModal } from "./SideBar/RequestsModal";
import { useGetConversationsQuery } from '../../services/chatApi';



export const UserNavbar = () => {
    const [isAsideBarOpen, setIsAsideBarOpen] = useState(false);
    const [isFriendListOpen, setIsFriendListOpen] = useState(false)
    const [isRequestsListOpen, setIsRequestsListOpen] = useState(false)
    const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const navigate = useNavigate();
    const user = useSelector(state => state.auth.user)
    const { data: chatData } = useGetConversationsQuery()
    const unreadCount = (chatData?.data || []).reduce((total, conversation) => total + (conversation.unread_count || 0), 0)


    return (
        <>
            {/* HEADER */}
            <header className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0">
                <Logo />


                <nav className="flex items-center md:gap-8 gap-2 tracking-wide mr-3">
                    <Buttons text="/navbar/home4.png" to="/" />
                    {user.role === 'ADMIN' && <Buttons text='/navbar/dashboard.png' to='/admin/dashboard'/>}
                    <Buttons text="/navbar/exp4.png" to="/my-college-experiences" />
                    <div className="relative">
                        <Buttons text="/navbar/send1.png" to="/inbox" />
                        {unreadCount > 0 && <span aria-label={`${unreadCount} unread messages`} className="absolute -top-2 -right-2 rounded-full bg-blue-600 text-white text-xs px-1">{unreadCount}</span>}
                    </div>
                    <button onClick={() => setIsFriendListOpen(prev => !prev)} className='rounded-lg transition cursor-pointer hover:bg-gray-200 hover:shadow-md p-1 '>
                        <img className="h-7 w-7" src={'/navbar/friends.png'} alt="" />
                    </button>

                    {/* Burger Menu */}
                    <button
                        onClick={() => setIsAsideBarOpen(true)}
                        className="p-1 rounded-xl hover:bg-gray-100 cursor-pointer transition"
                    >
                        <img className="h-7 w-7" src={'/navbar/menu.png'} alt="" />
                    </button>
                </nav>
            </header>

            {/* BACKDROP  FOR SIDEBAR*/}
            <div
                onClick={() => setIsAsideBarOpen(false)}
                className={`
                fixed inset-0 z-50
                backdrop-blur-sm
                background-transparent
                transition-opacity duration-300 ease-out
                ${isAsideBarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}
            `}
            />


            {/* Logout Modal */}
            {isLogoutModalOpen && (
                <LogoutModal onCancel={() => setIsLogoutModalOpen(false)} />
            )
            }

            {isFriendListOpen && <FriendsModal close={() => setIsFriendListOpen(false)} />}

            {isRequestsListOpen && <RequestsModal close={() => setIsRequestsListOpen(false)} />}

            {/* SIDEBAR */}
            <aside
                className={`fixed top-0 right-0 h-full w-72 bg-white shadow-xl z-60 transform transition-transform duration-300 ${isAsideBarOpen ? "translate-x-0" : "translate-x-full"}`}
            >


                <div className="flex justify-between items-center px-5 p-5">

                    <div className="flex  items-center gap-3">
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

                <div className="flex flex-col px-5 py-1 gap-2 text-sm">
                    <SidebarItem
                        label="Profile"
                        onClick={() => navigate("/profile")}
                    />

                    <button
                        onClick={() => setIsRequestsListOpen(prev => !prev)}
                        className={`text-left cursor-pointer px-4 py-2 rounded-2xl transition 
                         text-gray-800 hover:bg-gray-200`}
                    >
                        <div>Requests</div>
                    </button>

                    <SidebarItem
                        label="Find Peoples"
                        onClick={() => navigate("/find-peoples")}
                    />
                    <SidebarItem
                        label="Manage Account"
                        onClick={() => navigate("/manage-account")}
                    />
                    <SidebarItem
                        label="Logout"
                        danger
                        onClick={() => setIsLogoutModalOpen(true)}
                    />
                </div>
            </aside>

        </>
    );
};


