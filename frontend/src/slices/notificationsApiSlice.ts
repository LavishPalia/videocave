import { NOTIFICATIONS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const notificationsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: ({ page = 1, limit = 20 }: { page?: number; limit?: number } = {}) => ({
        url: `${NOTIFICATIONS_URL}?page=${page}&limit=${limit}`,
      }),
      providesTags: ["Notification"],
    }),

    markNotificationRead: builder.mutation({
      query: (notificationId: string) => ({
        url: `${NOTIFICATIONS_URL}/${notificationId}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notification"],
    }),

    markAllNotificationsRead: builder.mutation({
      query: () => ({
        url: `${NOTIFICATIONS_URL}/read-all`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notification"],
    }),

    deleteNotification: builder.mutation({
      query: (notificationId: string) => ({
        url: `${NOTIFICATIONS_URL}/${notificationId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
} = notificationsApiSlice;
