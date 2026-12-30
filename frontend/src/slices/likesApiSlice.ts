import { LIKES_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const likesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // request to backend to toggle video like (optimistic)
    toggleVideoLikes: builder.mutation({
      query: (videoId) => ({
        url: `${LIKES_URL}/toggle/v/${videoId}`,
        method: "POST",
      }),
      async onQueryStarted(videoId, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          apiSlice.util.updateQueryData(
            "getVideoById" as never,
            videoId as never,
            (draft: {
              data?: { isLiked?: boolean; likesCount?: number };
            }) => {
              if (!draft?.data) return;
              const currentlyLiked = Boolean(draft.data.isLiked);
              draft.data.isLiked = !currentlyLiked;
              draft.data.likesCount = Math.max(
                0,
                (draft.data.likesCount ?? 0) + (currentlyLiked ? -1 : 1)
              );
            }
          )
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: ["Like", "Video"],
    }),

    // request to backend to toggle comment like (optimistic)
    toggleCommentLike: builder.mutation({
      query: (commentId: string) => ({
        url: `${LIKES_URL}/toggle/c/${commentId}`,
        method: "POST",
      }),
      async onQueryStarted(commentId, { dispatch, getState, queryFulfilled }) {
        const patches: Array<{ undo: () => void }> = [];
        const queries = (
          getState() as {
            api?: {
              queries?: Record<
                string,
                { endpointName?: string; originalArgs?: unknown }
              >;
            };
          }
        ).api?.queries;

        if (queries) {
          for (const entry of Object.values(queries)) {
            if (
              entry?.endpointName === "getVideoComments" &&
              entry.originalArgs !== undefined
            ) {
              const patch = dispatch(
                apiSlice.util.updateQueryData(
                  "getVideoComments" as never,
                  entry.originalArgs as never,
                  (draft: {
                    data?: {
                      videoComments?: Array<{
                        _id: string;
                        isLiked?: boolean;
                        likesCount?: number;
                        replies?: Array<{
                          _id: string;
                          isLiked?: boolean;
                          likesCount?: number;
                        }>;
                      }>;
                    };
                  }) => {
                    const list = draft?.data?.videoComments;
                    if (!list) return;
                    for (const comment of list) {
                      if (comment._id === commentId) {
                        const liked = Boolean(comment.isLiked);
                        comment.isLiked = !liked;
                        comment.likesCount = Math.max(
                          0,
                          (comment.likesCount ?? 0) + (liked ? -1 : 1)
                        );
                        return;
                      }
                      for (const reply of comment.replies ?? []) {
                        if (reply._id === commentId) {
                          const liked = Boolean(reply.isLiked);
                          reply.isLiked = !liked;
                          reply.likesCount = Math.max(
                            0,
                            (reply.likesCount ?? 0) + (liked ? -1 : 1)
                          );
                          return;
                        }
                      }
                    }
                  }
                )
              );
              patches.push(patch);
            }
          }
        }

        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
      invalidatesTags: ["Comment"],
    }),

    // request to backend to toggle tweet/community post like
    toggleTweetLike: builder.mutation({
      query: (tweetId: string) => ({
        url: `${LIKES_URL}/toggle/t/${tweetId}`,
        method: "POST",
      }),
      invalidatesTags: ["Tweet"],
    }),

    // liked videos of a user
    getLikedVideos: builder.query({
      query: () => ({
        url: `${LIKES_URL}/videos`,
      }),
      providesTags: ["Like"],
    }),
  }),
});

export const {
  useToggleVideoLikesMutation,
  useToggleCommentLikeMutation,
  useToggleTweetLikeMutation,
  useGetLikedVideosQuery,
} = likesApiSlice;
