import { SUBSCRIPTIONS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const subscriptionsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // request to backend to get the list of subscribed channels
    getUserSubscriptions: builder.query({
      query: (subscriberId) => ({
        url: `${SUBSCRIPTIONS_URL}/u/${subscriberId}`,
      }),
      providesTags: ["Subscription"],
    }),

    // request to toggle the channel subscription
    toggleSubscription: builder.mutation({
      query: (userId) => ({
        url: `${SUBSCRIPTIONS_URL}/c/${userId}`,
        method: "POST",
      }),
      invalidatesTags: ["Subscription"],
    }),

    //
    getLatestVideoFromSubscribedChannels: builder.query({
      query: (userId) => ({
        url: `${SUBSCRIPTIONS_URL}/u/${userId}/latest`,
      }),
      providesTags: ["Subscription", "Video"],
    }),
  }),
});

export const {
  useGetUserSubscriptionsQuery,
  useToggleSubscriptionMutation,
  useGetLatestVideoFromSubscribedChannelsQuery,
} = subscriptionsApiSlice;
