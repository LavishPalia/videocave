import { useCallback } from "react";
import { toast } from "react-toastify";

import { useAppDispatch } from "@/app/hooks";
import { apiSlice } from "@/slices/apiSlice";
import { logoutUser } from "@/slices/authSlice";
import { clearSubscriptions } from "@/slices/subscriptionsSlice";
import { useLogoutMutation } from "@/slices/usersApiSlice";

/**
 * Logs the user out: the server revokes the refresh token and clears the auth
 * cookies, and only then is the local session cleared. If the server can't be
 * reached the session is still alive, so keep it and let the user retry
 * rather than pretending they are signed out.
 */
export const useLogout = () => {
  const dispatch = useAppDispatch();
  const [logoutRequest, { isLoading }] = useLogoutMutation();

  return useCallback(async () => {
    if (isLoading) return;

    try {
      await logoutRequest().unwrap();
    } catch (error) {
      console.error("Logout request failed:", error);
      toast.error("Couldn't log out. Check your connection and try again.");
      return;
    }

    dispatch(logoutUser(null));
    dispatch(clearSubscriptions());
    dispatch(apiSlice.util.resetApiState());
    toast.success("Logout Successful");
  }, [dispatch, isLoading, logoutRequest]);
};
