import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUser, logout } from "../features/auth/authSlice";
import { AuthBootstarpLoader } from "../components/Loader/AuthBootstarpLoader";
import { useGetMeQuery } from "../services/authApi";


export const AuthBootstrap = ({ children }) => {
    const dispatch = useDispatch();
    const authChecked = useSelector(state => state.auth.authChecked);

    const { data, error } = useGetMeQuery(undefined, { skip: authChecked });

    useEffect(() => {
        if (data?.data) {
            dispatch(setUser(data.data));
        } else if (error) {
            dispatch(logout());
        }
    }, [data, error, dispatch]);

    // Show loader until authChecked = true
    if (!authChecked) {
        return <AuthBootstarpLoader />;
    }



    return children;
};

