import { createSlice } from "@reduxjs/toolkit";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access failures
    }
    return fallback;
  }
}

const initialState = {
  user: readStorage<any>("user", null),
  isLoggedIn: readStorage<boolean>("loginStatus", false),
  accessToken: readStorage<string | null>("at", null),
  refreshToken: readStorage<string | null>("rt", null),
  logoutMessage: null as string | null,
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
      state.refreshToken = null;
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
