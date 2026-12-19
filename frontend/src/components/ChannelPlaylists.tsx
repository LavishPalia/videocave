import { Globe, ListVideo, Loader2, Lock } from "lucide-react";
import { useGetUserPlaylistsQuery } from "@/slices/playlistApiSlice";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import NoThumbnail from "@/assets/no_thumbnail.png";

interface PlaylistItem {
  _id: string;
  name: string;
  description: string;
  isPublic?: boolean;
  updatedAt: string;
  videos: {
    _id?: string;
    title?: string;
    thumbnail?: string;
  }[];
}

interface ChannelPlaylistsProps {
  channelId: string;
  isOwner: boolean;
}

const ChannelPlaylists = ({ channelId, isOwner }: ChannelPlaylistsProps) => {
  const { data, isLoading, isError } = useGetUserPlaylistsQuery(channelId, {
    skip: !channelId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 size={24} className="mr-2 animate-spin" />
        <span>Loading playlists...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-16 text-center text-red-500">
        Failed to load playlists. Please try again.
      </div>
    );
  }

  const playlists: PlaylistItem[] = data?.data || [];

  if (playlists.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
        <ListVideo size={44} strokeWidth={1.25} className="mb-3" />
        <p className="text-base font-medium text-foreground">
          No playlists yet
        </p>
        <p className="mt-1 text-sm">
          {isOwner
            ? "Create a public playlist to feature it on your channel."
            : "This channel hasn't shared any public playlists yet."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 py-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {playlists.map((playlist) => {
        const validVideos = (playlist.videos || []).filter(
          (v) => v && v._id
        );
        const firstVideo = validVideos[0];
        const watchUrl = firstVideo
          ? `/watch?v=${firstVideo._id}&list=${playlist._id}`
          : `/playlist?list=${playlist._id}`;
        const isPublic = playlist.isPublic !== false;

        return (
          <div key={playlist._id} className="flex flex-col">
            <a
              href={watchUrl}
              className="relative block overflow-hidden rounded-xl aspect-video bg-muted group"
            >
              <img
                src={firstVideo?.thumbnail || NoThumbnail}
                alt={playlist.name}
                className="object-cover w-full h-full transition-transform duration-200 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-white rounded bg-black/75">
                <ListVideo size={13} />
                <span>
                  {validVideos.length}{" "}
                  {validVideos.length === 1 ? "video" : "videos"}
                </span>
              </div>
            </a>

            <div className="mt-2.5 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={watchUrl}
                  className="text-sm font-semibold leading-snug line-clamp-2 hover:text-sky-500 transition-colors"
                >
                  {playlist.name}
                </a>
                {isOwner && (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded shrink-0 ${
                      isPublic
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {isPublic ? <Globe size={11} /> : <Lock size={11} />}
                    {isPublic ? "Public" : "Private"}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Updated {formatTimeAgo(new Date(playlist.updatedAt))}
              </p>
              <a
                href={`/playlist?list=${playlist._id}`}
                className="inline-block text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                View full playlist
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChannelPlaylists;
