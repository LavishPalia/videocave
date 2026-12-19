import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: JSON.parse(localStorage.getItem("user")!) || null,
  isLoggedIn: JSON.parse(localStorage.getItem("loginStatus")!) || false,
  accessToken: JSON.parse(localStorage.getItem("at")!) || null,
  refreshToken: JSON.parse(localStorage.getItem("rt")!) || null,
  logoutMessage: null,
  // Bumped on every logout, so work started before a logout (e.g. an
  // in-flight token refresh) can tell the session it belonged to has ended.
  sessionVersion: 0,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUserCredentials: (state, action) => {
      state.isLoggedIn = true;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;

      localStorage.setItem("loginStatus", JSON.stringify(state.isLoggedIn));
      localStorage.setItem("user", JSON.stringify(state.user));
      localStorage.setItem("at", JSON.stringify(state.accessToken));
      localStorage.setItem("rt", JSON.stringify(state.refreshToken));
    },

    logoutUser: (state, action) => {
      state.sessionVersion += 1;
      state.isLoggedIn = false;
      state.user = null;
      state.accessToken = null;
      state.logoutMessage = action.payload || null;

      localStorage.removeItem("loginStatus");
      localStorage.removeItem("user");
      localStorage.removeItem("at");
      localStorage.removeItem("rt");
    },

    clearLogoutMessage: (state) => {
      state.logoutMessage = null;
    },

    updateUserPostEmailVerification: (state, action) => {
      state.user = action.payload;
      localStorage.setItem("user", JSON.stringify(state.user));
    },
  },
});

export const {
  logoutUser,
  setUserCredentials,
  clearLogoutMessage,
  updateUserPostEmailVerification,
} = authSlice.actions;

export default authSlice.reducer;
