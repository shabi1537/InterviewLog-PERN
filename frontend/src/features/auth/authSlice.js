import { createSlice } from "@reduxjs/toolkit";

// const initialState = {
//     user: null,             
//     isAuthenticated: false, 
//     role: null,         
// };

// const authSlice = createSlice({
//     name: "auth",
//     initialState,

//     reducers: {
//         setCredentials: (state, action) => {
//             state.user = action.payload;
//             state.isAuthenticated = true;
//             state.status = "authenticated";
//         },

//         clearAuth: (state) => {
//             state.user = null;
//             state.isAuthenticated = false;
//             state.status = "guest";
//         },

//         startCheckingSession: (state) => {
//             state.status = "checking";
//         },
//     },
// });

// export const { setCredentials, clearAuth, startCheckingSession } =
//     authSlice.actions;

// export default authSlice.reducer;







const initialState = {
    user: null,
    role: null,
    isAuthenticated: false,
    authChecked: false, //used to check is checking user is authenticated finished or not
};

export const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.role = action.payload.role;
            state.isAuthenticated = true;
            state.authChecked = true;
        },
        markAuthChecked: (state) => {
            state.authChecked = true;
        },
        logout: (state) => {
            state.user = null;
            state.role = null;
            state.isAuthenticated = false;
            state.authChecked = true;
        },
    },
});


export const { setUser, logout, markAuthChecked } = authSlice.actions

export default authSlice.reducer