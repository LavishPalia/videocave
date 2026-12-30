import { TWEETS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const tweetsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getFeedTweets: builder.query({
      query: (limit = 6) => ({
        url: `${TWEETS_URL}/feed?limit=${limit}`,
      }),
      providesTags: ["Tweet"],
    }),

    getUserTweets: builder.query({
      query: (userId: string) => ({
        url: `${TWEETS_URL}/user/${userId}`,
      }),
      providesTags: ["Tweet"],
    }),

    createTweet: builder.mutation({
      query: ({
        content,
        image,
        type = "text",
        pollOptions,
        videoId,
      }: {
        content: string;
        image?: File | null;
        type?: "text" | "poll" | "video";
        pollOptions?: string[];
        videoId?: string;
      }) => {
        const formData = new FormData();
        formData.append("type", type);
        formData.append("content", content);
        if (type === "text" && image) {
          formData.append("image", image);
        }
        if (type === "poll" && pollOptions) {
          formData.append("pollOptions", JSON.stringify(pollOptions));
        }
        if (type === "video" && videoId) {
          formData.append("videoId", videoId);
        }
        return {
          url: TWEETS_URL,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Tweet"],
    }),

    votePoll: builder.mutation({
      query: ({
        tweetId,
        optionId,
      }: {
        tweetId: string;
        optionId: string;
      }) => ({
        url: `${TWEETS_URL}/${tweetId}/vote`,
        method: "POST",
        body: { optionId },
      }),
      invalidatesTags: ["Tweet"],
    }),

    updateTweet: builder.mutation({
      query: ({ tweetId, content }: { tweetId: string; content: string }) => ({
        url: `${TWEETS_URL}/${tweetId}`,
        method: "PATCH",
        body: { content },
      }),
      invalidatesTags: ["Tweet"],
    }),

    deleteTweet: builder.mutation({
      query: (tweetId: string) => ({
        url: `${TWEETS_URL}/${tweetId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Tweet"],
    }),
  }),
});

export const {
  useGetFeedTweetsQuery,
  useGetUserTweetsQuery,
  useCreateTweetMutation,
  useVotePollMutation,
  useUpdateTweetMutation,
  useDeleteTweetMutation,
} = tweetsApiSlice;
