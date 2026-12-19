import { useCallback } from "react";
import { toast } from "react-toastify";

import { useAppDispatch } from "@/app/hooks";
import { apiSlice } from "@/slices/apiSlice";
import { logoutUser } from "@/slices/authSlice";
import { useLogoutMutation } from "@/slices/usersApiSlice";

/**
 * Logs the user out everywhere it matters: the server revokes the refresh
 * token and clears the auth cookies, then the local session is cleared.
 */
export const useLogout = () => {
  const dispatch = useAppDispatch();
  const [logoutRequest] = useLogoutMutation();

  return useCallback(async () => {
    try {
      await logoutRequest().unwrap();
    } catch (error) {
      // Still clear the local session (e.g. the access token already expired
      // or the network is down).
      console.error("Logout request failed:", error);
    }

    dispatch(logoutUser(null));
    dispatch(apiSlice.util.resetApiState());
    toast.success("Logout Successful");
  }, [dispatch, logoutRequest]);
};
