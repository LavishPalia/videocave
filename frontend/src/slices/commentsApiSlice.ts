import { COMMENTS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const commentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // get all comments on a video
    getVideoComments: builder.query({
      query: (videoId) => ({
        url: `${COMMENTS_URL}/${videoId}`,
      }),
      providesTags: ["Comment"],
    }),

    addComment: builder.mutation({
      query: ({
        videoId,
        comment,
        parentComment,
      }: {
        videoId: string;
        comment: string;
        parentComment?: string;
      }) => {
        return {
          url: `${COMMENTS_URL}/${videoId}`,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            parentComment ? { comment, parentComment } : { comment }
          ),
        };
      },
      invalidatesTags: ["Comment"],
    }),

    updateComment: builder.mutation({
      query: ({ commentId, updatedComment }) => ({
        url: `${COMMENTS_URL}/c/${commentId}`,
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ updatedComment }),
      }),
      invalidatesTags: ["Comment"],
    }),

    deleteComment: builder.mutation({
      query: (commentId) => ({
        url: `${COMMENTS_URL}/c/${commentId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Comment"],
    }),
  }),
});

export const {
  useGetVideoCommentsQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = commentsApiSlice;
