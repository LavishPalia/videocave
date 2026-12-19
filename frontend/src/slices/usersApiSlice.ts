import { USERS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";
// import { IResponse, LoginApiReponse } from "@/types";

// type LoginParams = {
//   email: string;
//   password: string;
// };

export const usersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // login request to backend
    login: builder.mutation({
      query: (userData) => ({
        url: `${USERS_URL}/login`,
        method: "POST",
        body: userData,
      }),
    }),

    // logout: revokes the refresh token server-side and clears auth cookies
    logout: builder.mutation<void, void>({
      query: () => ({
        url: `${USERS_URL}/logout`,
        method: "POST",
        // Skip the proactive token refresh so logout always reaches the server.
        skipReauth: true,
      }),
    }),

    // register request to backend
    register: builder.mutation({
      query: (data) => {
        return {
          url: `${USERS_URL}/register/initial`,
          method: "POST",
          body: data,
        };
      },
    }),

    updateProfileDetails: builder.mutation({
      query: ({ data, onProgress }) => {
        const formData = new FormData();

        formData.append("userName", data.userName);
        formData.append("avatar", data.avatar);
        formData.append("coverImage", data.coverImage);

        return {
          url: `${USERS_URL}/register/complete`,
          method: "POST",
          body: formData,
          headers: { "Content-Type": "multipart/form-data" },
          useProgress: true, // Activate progress tracking
          onProgress, // Pass the progress callback
        };
      },
    }),

    // get current logged in user
    getCurrentUser: builder.query({
      query: () => ({
        url: `${USERS_URL}/current-user`,
      }),
    }),

    // get Users channel details
    getUserChannelDetails: builder.query({
      query: (userId) => ({
        url: `${USERS_URL}/c/${userId}`,
      }),
    }),

    // forgot password request
    forgotPassword: builder.mutation({
      query: (data) => ({
        url: `${USERS_URL}/forgot-password`,
        method: "POST",
        body: data,
      }),
    }),

    // Add this to your existing usersApiSlice

    resetPassword: builder.mutation({
      query: ({ token, newPassword }) => ({
        url: `${USERS_URL}/reset-password/${token}`,
        method: "POST",
        body: { newPassword },
      }),
    }),

    // request for verification of email
    verifyEmail: builder.mutation({
      query: (token) => ({
        url: `${USERS_URL}/verify-email/${token}`,
        method: "POST",
      }),
    }),

    // resend verification email
    resendVerificationEmail: builder.mutation({
      query: (data) => {
        return {
          url: `${USERS_URL}/resend-verification-email`,
          method: "POST",
          body: data,
        };
      },
    }),

    // update account details (fullName, email)
    updateAccountDetails: builder.mutation({
      query: (data: { fullName?: string; email?: string }) => ({
        url: `${USERS_URL}/update-account`,
        method: "PATCH",
        body: data,
      }),
    }),

    // update avatar image
    updateUserAvatar: builder.mutation({
      query: (file: File) => {
        const formData = new FormData();
        formData.append("avatar", file);
        return {
          url: `${USERS_URL}/avatar`,
          method: "PATCH",
          body: formData,
        };
      },
    }),

    // update cover image
    updateUserCoverImage: builder.mutation({
      query: (file: File) => {
        const formData = new FormData();
        formData.append("coverImage", file);
        return {
          url: `${USERS_URL}/cover-image`,
          method: "PATCH",
          body: formData,
        };
      },
    }),

    // change password
    changePassword: builder.mutation({
      query: (data: {
        oldPassword: string;
        newPassword: string;
        confirmNewPassword: string;
      }) => ({
        url: `${USERS_URL}/change-password`,
        method: "POST",
        body: data,
      }),
    }),

    // Watch Later
    getWatchLater: builder.query({
      query: () => ({
        url: `${USERS_URL}/watch-later`,
      }),
      providesTags: ["WatchLater"],
    }),

    toggleWatchLater: builder.mutation({
      query: (
        arg: string | { videoId: string; action?: "add" | "remove" }
      ) => {
        const videoId = typeof arg === "string" ? arg : arg.videoId;
        const action = typeof arg === "string" ? undefined : arg.action;
        return {
          url: `${USERS_URL}/watch-later/${videoId}`,
          method: "PATCH",
          body: action ? { action } : undefined,
        };
      },
      invalidatesTags: ["WatchLater"],
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
  useGetCurrentUserQuery,
  useGetUserChannelDetailsQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useResendVerificationEmailMutation,
  useVerifyEmailMutation,
  useUpdateProfileDetailsMutation,
  useUpdateAccountDetailsMutation,
  useUpdateUserAvatarMutation,
  useUpdateUserCoverImageMutation,
  useChangePasswordMutation,
  useGetWatchLaterQuery,
  useToggleWatchLaterMutation,
} = usersApiSlice;
