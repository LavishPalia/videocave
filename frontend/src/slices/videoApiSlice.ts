import { VIDEOS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const videosApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // request to backend to get all videos
    getAllVideos: builder.query({
      query: ({ page = 1, limit = 10, category }: { page?: number; limit?: number; category?: string }) => {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          sortBy: "createdAt",
          sortType: "-1",
        });
        if (category && category !== "All") {
          params.set("category", category);
        }
        return {
          url: `${VIDEOS_URL}?${params.toString()}`,
        };
      },
      providesTags: ["Video"],
    }),

    // request to backend to get suggested/related videos for a video
    getSuggestedVideos: builder.query({
      query: ({ videoId, limit = 15 }: { videoId: string; limit?: number }) => ({
        url: `${VIDEOS_URL}/suggested/${videoId}?limit=${limit}`,
      }),
      providesTags: ["Video"],
    }),

    // request to backend to get shorts
    getShorts: builder.query({
      query: ({ page = 1, limit = 10 }: { page?: number; limit?: number } = {}) => ({
        url: `${VIDEOS_URL}/shorts?page=${page}&limit=${limit}`,
      }),
      providesTags: ["Video"],
    }),

    // request to backend to get a single video
    getVideoById: builder.query({
      query: (videoId) => ({
        url: `${VIDEOS_URL}/${videoId}`,
      }),
      providesTags: ["Video"],
    }),

    // request to backend to get published videos for a channel
    getPublishedVideosByChannel: builder.query({
      query: ({ userId, sortBy = "latest", sortType = "desc" }) => ({
        url: `${VIDEOS_URL}/u/${userId}/published?sortBy=${sortBy}&sortType=${sortType}`,
      }),
      providesTags: ["Video"],
    }),

    getVideosDataByChannel: builder.query({
      query: (userId) => ({
        url: `${VIDEOS_URL}/u/${userId}/all`,
      }),
      providesTags: ["Video"],
    }),

    publishVideo: builder.mutation({
      query: ({ data, onProgress }) => {
        const formData = new FormData();

        formData.append("title", data.title);
        formData.append("description", data.description);
        formData.append("thumbnail", data.thumbnail);
        formData.append("videoFile", data.videoFile);
        formData.append("playlistIds", JSON.stringify(data.playlistIds)); // Convert array to JSON string
        formData.append("visibility", data.visibility);
        if (data.category !== undefined) {
          formData.append("category", data.category);
        }
        if (data.tags !== undefined) {
          formData.append("tags", JSON.stringify(data.tags));
        }
        if (data.isShort !== undefined) {
          formData.append("isShort", String(Boolean(data.isShort)));
        }

        return {
          url: VIDEOS_URL,
          method: "POST",
          body: formData,
          useProgress: true, // Activate progress tracking
          onProgress, // Pass the progress callback
        };
      },
      invalidatesTags: ["Video"],
    }),

    updateVideo: builder.mutation({
      query: ({ data }) => {
        const formData = new FormData();

        formData.append("title", data.title);
        formData.append("description", data.description);
        if (data.thumbnail instanceof File) {
          formData.append("thumbnail", data.thumbnail);
        }
        formData.append("playlistIds", JSON.stringify(data.playlistIds)); // Convert array to JSON string
        formData.append("visibility", data.visibility);
        if (data.category !== undefined) {
          formData.append("category", data.category);
        }
        if (data.tags !== undefined) {
          formData.append("tags", JSON.stringify(data.tags));
        }
        if (data.isShort !== undefined) {
          formData.append("isShort", String(Boolean(data.isShort)));
        }

        return {
          url: `${VIDEOS_URL}/${data._id}`,
          method: "PATCH",
          body: formData,
        };
      },
      invalidatesTags: ["Video"],
    }),

    searchVideosAndChannels: builder.query({
      query: (query) => ({
        url: `${VIDEOS_URL}/search?query=${encodeURIComponent(query)}`,
      }),
    }),

    deleteVideo: builder.mutation({
      query: (videoId: string) => ({
        url: `${VIDEOS_URL}/${videoId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Video", "Playlist", "Like"],
    }),

    togglePublishStatus: builder.mutation({
      query: (videoId: string) => ({
        url: `${VIDEOS_URL}/toggle/publish/${videoId}`,
        method: "PATCH",
      }),
      invalidatesTags: ["Video"],
    }),
  }),
});

export const {
  useGetAllVideosQuery,
  useGetShortsQuery,
  useGetSuggestedVideosQuery,
  useGetVideoByIdQuery,
  useGetPublishedVideosByChannelQuery,
  usePublishVideoMutation,
  useUpdateVideoMutation,
  useGetVideosDataByChannelQuery,
  useSearchVideosAndChannelsQuery,
  useDeleteVideoMutation,
  useTogglePublishStatusMutation,
} = videosApiSlice;
