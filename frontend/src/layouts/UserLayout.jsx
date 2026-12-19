import React from "react";
import {NavLink, Outlet } from "react-router-dom";
import { UserNavbar } from "../components/UserNavbar/UserNavbar";

export const UserLayout = () => {
  return (
    <>
    <UserNavbar/>
    <Outlet/>
    </>
  );
};


