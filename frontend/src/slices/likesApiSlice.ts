import { LIKES_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const likesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // request to backend to toggle video like
    toggleVideoLikes: builder.mutation({
      query: (videoId) => ({
        url: `${LIKES_URL}/toggle/v/${videoId}`,
        method: "POST",
      }),
    }),

    // request to backend to toggle comment like
    toggleCommentLike: builder.mutation({
      query: (commentId: string) => ({
        url: `${LIKES_URL}/toggle/c/${commentId}`,
        method: "POST",
      }),
    }),

    // request to backend to toggle tweet/community post like
    toggleTweetLike: builder.mutation({
      query: (tweetId: string) => ({
        url: `${LIKES_URL}/toggle/t/${tweetId}`,
        method: "POST",
      }),
    }),

    // liked videos of a user
    getLikedVideos: builder.query({
      query: () => ({
        url: `${LIKES_URL}/videos`,
      }),
    }),
  }),
});

export const {
  useToggleVideoLikesMutation,
  useToggleCommentLikeMutation,
  useToggleTweetLikeMutation,
  useGetLikedVideosQuery,
} = likesApiSlice;
