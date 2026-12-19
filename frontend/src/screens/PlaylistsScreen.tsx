import {
  EllipsisVertical,
  Globe,
  ListVideo,
  Loader2,
  Lock,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import AuthGateEmptyState from "@/components/AuthGateEmptyState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import { formatTimeAgo } from "@/utils/formatTimeAgo";

import { useAppSelector } from "@/app/hooks";
import "react-toastify/dist/ReactToastify.css";
import {
  useDeletePlaylistMutation,
  useGetUserPlaylistsQuery,
  useUpdatePlaylistMutation,
} from "@/slices/playlistApiSlice";
import NoThumbnail from "../assets/no_thumbnail.png";
import Button from "@/components/Button";

interface IPlaylist {
  name: string;
  description: string;
  _id: string;
  isPublic?: boolean;
  updatedAt: string;
  videos: {
    _id: string;
    title: string;
    duration: number;
    thumbnail: string;
    views: number;
  }[];
}

const PlaylistsScreen = () => {
  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const userId = user?._id;

  const {
    data: playlists,
    isLoading: isPlaylistsLoading,
    refetch,
  } = useGetUserPlaylistsQuery(userId, { skip: !isLoggedIn || !userId });

  const [updatePlaylist] = useUpdatePlaylistMutation();
  const [deletePlaylist] = useDeletePlaylistMutation();

  const handleToggleVisibility = async (playlist: IPlaylist) => {
    const nextIsPublic = playlist.isPublic === false;
    try {
      await updatePlaylist({
        playlistId: playlist._id,
        isPublic: nextIsPublic,
      }).unwrap();
      toast.success(
        `Playlist is now ${nextIsPublic ? "public" : "private"}`
      );
      refetch();
    } catch (_err) {
      toast.error("Failed to update playlist visibility");
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    try {
      await deletePlaylist(playlistId).unwrap();
      toast.success("Playlist deleted");
      refetch();
    } catch (_err) {
      toast.error("Failed to delete playlist");
    }
  };

  const noPlaylistsFound = !isPlaylistsLoading && playlists?.data?.length === 0;

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col h-screen">
        <PageHeader />
        <div className="grid grid-cols-[auto,1fr] flex-grow overflow-hidden">
          <Sidebar />
          <AuthGateEmptyState
            icon={<ListVideo size={88} strokeWidth={1.25} />}
            title="Enjoy your favorite videos"
            description="Sign in to access videos that you've liked or saved."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <PageHeader />
      <div className="grid grid-cols-[auto,1fr] flex-grow overflow-hidden">
        <Sidebar />
        <div className="px-4 pb-6 overflow-auto md:px-8">
          {isPlaylistsLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 size={48} className="animate-spin text-muted" />
              <p className="ml-4 text-2xl font-medium">Loading playlists...</p>
            </div>
          ) : noPlaylistsFound ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-3xl font-semibold text-muted-foreground">
                No playlists found.
              </p>
              <p className="mt-2 text-lg text-muted-foreground">
                Start creating one to see it here!
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {playlists?.data?.map((playlist: IPlaylist) => {
                const validVideos = (playlist.videos || []).filter(
                  (v) => v && v._id
                );
                const firstVideo = validVideos[0];
                const isPublic = playlist.isPublic !== false;
                let watchUrl = firstVideo
                  ? `/watch?v=${firstVideo._id}&list=${playlist._id}`
                  : `/playlist?list=${playlist._id}`;
                return (
                  <div
                    key={playlist._id}
                    className="flex flex-col rounded-lg shadow-md"
                  >
                    <a href={watchUrl} className="block">
                      <img
                        src={firstVideo?.thumbnail || NoThumbnail}
                        alt={playlist.name}
                        className="object-cover w-full h-full rounded-lg aspect-video"
                        loading="lazy"
                      />
                    </a>
                    <div className="relative py-2">
                      <a href={watchUrl}>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-2 max-w-[70%]">
                          {playlist.name}
                        </h2>
                      </a>
                      <div className="flex flex-wrap items-center gap-2 my-2">
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded ${
                            isPublic
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isPublic ? <Globe size={11} /> : <Lock size={11} />}
                          {isPublic ? "Public" : "Private"}
                        </span>
                        <p className="text-sm text-muted-foreground">
                          updated {formatTimeAgo(new Date(playlist.updatedAt))}{" "}
                          •
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {validVideos.length}{" "}
                          {validVideos.length === 1 ? "video" : "videos"}
                        </p>
                      </div>

                      <a
                        href={`/playlist?list=${playlist._id}`}
                        className="text-sm hover:text-sky-500 transition-colors"
                      >
                        View full playlist
                      </a>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-1"
                            aria-label="Playlist Options"
                          >
                            <EllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => handleToggleVisibility(playlist)}
                            className="gap-2 cursor-pointer"
                          >
                            {isPublic ? (
                              <>
                                <Lock size={15} />
                                <span>Make private</span>
                              </>
                            ) : (
                              <>
                                <Globe size={15} />
                                <span>Make public</span>
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDeletePlaylist(playlist._id)}
                            className="gap-2 text-red-500 cursor-pointer focus:text-red-500"
                          >
                            <Trash2 size={15} />
                            <span>Delete playlist</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlaylistsScreen;
