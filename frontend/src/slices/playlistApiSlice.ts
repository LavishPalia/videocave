import { PLAYLISTS_URL } from "@/constants";
import { apiSlice } from "./apiSlice";

export const playlistApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // request to backend to get users playlists
    getUserPlaylists: builder.query({
      query: (userId) => ({
        url: `${PLAYLISTS_URL}/user/${userId}`,
      }),
      providesTags: ["Playlist"],
    }),

    getUserPlaylistNames: builder.query({
      query: (userId) => ({
        url: `${PLAYLISTS_URL}/user/${userId}/playlistNames`,
      }),
      providesTags: ["Playlist"],
    }),

    // get playlist by id
    getPlaylistById: builder.query({
      query: (playlistId) => ({
        url: `${PLAYLISTS_URL}/${playlistId}`,
      }),
      providesTags: ["Playlist"],
    }),

    // fetch all playlist names and video flag
    getVideoFlagAndPlayListNames: builder.query({
      query: (videoId) => ({
        url: `${PLAYLISTS_URL}/contains-video/${videoId}`,
      }),
      providesTags: ["Playlist"],
    }),

    addVideoToPlaylist: builder.mutation({
      query: ({ videoId, playlistId }) => ({
        url: `${PLAYLISTS_URL}/add/${videoId}/${playlistId}`,
        method: "PATCH",
      }),
      invalidatesTags: ["Playlist"],
    }),

    removeVideoFromPlaylist: builder.mutation({
      query: ({ videoId, playlistId }) => ({
        url: `${PLAYLISTS_URL}/remove/${videoId}/${playlistId}`,
        method: "PATCH",
      }),
      invalidatesTags: ["Playlist"],
    }),

    // crete new playlist
    createPlaylist: builder.mutation({
      query: (data) => ({
        url: PLAYLISTS_URL,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Playlist"],
    }),

    // update playlist (name, description, isPublic)
    updatePlaylist: builder.mutation({
      query: ({
        playlistId,
        ...data
      }: {
        playlistId: string;
        name?: string;
        description?: string;
        isPublic?: boolean;
      }) => ({
        url: `${PLAYLISTS_URL}/${playlistId}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Playlist"],
    }),

    // delete playlist
    deletePlaylist: builder.mutation({
      query: (playlistId) => ({
        url: `${PLAYLISTS_URL}/${playlistId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Playlist"],
    }),
  }),
});

export const {
  useGetUserPlaylistsQuery,
  useGetUserPlaylistNamesQuery,
  useGetPlaylistByIdQuery,
  useGetVideoFlagAndPlayListNamesQuery,
  useAddVideoToPlaylistMutation,
  useRemoveVideoFromPlaylistMutation,
  useCreatePlaylistMutation,
  useUpdatePlaylistMutation,
  useDeletePlaylistMutation,
} = playlistApiSlice;
