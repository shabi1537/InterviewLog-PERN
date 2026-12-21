import { createBrowserRouter } from "react-router-dom";

//public routes
import { Home } from '../pages/Home/Home'
import { Login } from "../pages/Auth/Login";
import { SignUp } from "../pages/Auth/SignUp";
import { ForgotPassword } from "../pages/Auth/ForgotPassword"
import { ResetPassword } from "../pages/Auth/ResetPassword";
import { AccountCreationEmailSent } from "../pages/Auth/AccountCreationEmailSent";
import { AccountCreationVerifyEmail } from "../pages/Auth/AccountCreationVerifyEmail";

import { PublicRoute } from "./PublicRoute";
import { UserRoute } from "./UserRoute";

//protected routes

import { Me } from "../pages/User/Profile/Me"
import { AllCollegeExperiences } from "../pages/User/Experiences/CollegeExperience/AllCollegeExperiences";
import { FindPeople } from "../pages/User/FindPeople/FindPeople";
import { MyFriends } from "../pages/User/Friends/AllFriends/MyFriends";
import { Inbox } from "../pages/User/Inbox/Inbox";
import { AdminRoute } from "./AdminRoute";
import { ManageAccount } from "../pages/User/ManageAccount/ManageAccount";
import { ManageAccountLayout } from "../layouts/ManageAccountLayout";
import { DeleteAccount } from "../pages/User/ManageAccount/DeleteAccount";
import { ChangePassword } from "../pages/User/ManageAccount/ChangePassword";
import { DeactivateAccount } from "../pages/User/ManageAccount/DeactivateAccount";
import { EditProfile } from "../pages/User/ManageAccount/EditProfile";
import { FriendProfile } from "../pages/User/Friends/SinglrFriend/FriendProfile";
import { PostExperience } from "../pages/User/Experiences/PostExperience";
import { UpdateExperience } from "../pages/User/Experiences/UpdateExperience";
import { ViewExperience } from "../pages/User/Experiences/ViewExperience";
import { ErrorPage } from "../pages/404/ErrorPage";
import ContactUs from "../pages/ContactUs/ContactUs";
import { UserPage } from "../pages/OtherUser/UserPage";
import { Dashboard } from "../pages/Admin/Dashboard/Dashboard";



export const router = createBrowserRouter([

    { path: '/', element: <Home /> },
    { path: '/contact-us', element: <ContactUs /> },

    //public routes -> only visible when user is not logged in

    {
        element: <PublicRoute />,
        children: [
            { path: '/login', element: <Login /> },
            { path: '/signup', element: <SignUp /> },
            { path: '/forgot-password', element: <ForgotPassword /> },
            { path: '/reset-password', element: <ResetPassword /> },
            { path: "/verification-link-sent", element: <AccountCreationEmailSent /> },
            { path: "/verify-email", element: <AccountCreationVerifyEmail /> },
        ]
    },

    //private routes -> only visible when user is log in

    {
        element: <UserRoute />,
        children: [
            { path: '/profile', element: <Me /> },
            { path: '/my-college-experiences', element: <AllCollegeExperiences /> },
            { path: '/my-college-experiences/:id', element: <ViewExperience source="college" /> },
            { path: "/friends", element: <MyFriends /> },

            { path: "/inbox", element: <Inbox /> },
            {
                path: "/manage-account",
                element: <ManageAccountLayout />,
                children: [
                    { path: '', element: <ManageAccount /> },
                    { path: 'change-password', element: <ChangePassword /> },
                    { path: 'delete-account', element: <DeleteAccount /> },
                    { path: 'deactivate-account', element: <DeactivateAccount /> },
                    { path: 'edit-profile', element: <EditProfile /> }
                ]
            },
            { path: '/friend/:id', element: <FriendProfile /> },
            { path: '/post-experience', element: <PostExperience /> },
            { path: '/experience/:id', element: <ViewExperience source="mine" /> },
            { path: '/update-experience/:id', element: <UpdateExperience /> },

            //college-peoples
            { path: "/find-peoples", element: <FindPeople /> },
            { path: "/user/:id", element: <UserPage /> },
            { path: '*', element: <ErrorPage /> },

            //----------------------admin routes---------------------------------------
            {
                element: <AdminRoute />,
                children: [
                    { path: '/admin/dashboard', element: <Dashboard /> }
                ]
            }
        ]
    },

])
