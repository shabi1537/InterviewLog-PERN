import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser, markAuthChecked, logout } from "../features/auth/authSlice";
import { AuthBootstarpLoader } from "../components/Loader/AuthBootstarpLoader";
import { useGetMeQuery } from "../services/authApi";


export const AuthBootstrap = ({ children }) => {
    const dispatch = useDispatch();
    const authChecked = useSelector(state => state.auth.authChecked);

    const { data, error } = useGetMeQuery();

    useEffect(() => {
        if (data?.data?.user) {
            dispatch(setUser(data.data.user));
        } else if (error) {
            dispatch(markAuthChecked()); // ensures authChecked = true
        }
    }, [data, error, dispatch]);

    // Show loader until authChecked = true
    if (!authChecked) {
        return <AuthBootstarpLoader />;
    }



    return children;
};

