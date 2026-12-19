import { Clock, Loader2, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";
import { VIEW_FORMATTER } from "@/components/VideoGridItems";
import { formatDuration } from "@/utils/formatDuration";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import {
  useGetWatchLaterQuery,
  useToggleWatchLaterMutation,
} from "@/slices/usersApiSlice";
import { useAppSelector } from "@/app/hooks";
import { pluralize } from "@/utils/pluralize";

interface WatchLaterVideo {
  _id: string;
  title: string;
  thumbnail: string;
  duration: number;
  views: number;
  description?: string;
  createdAt: string;
  owner?: {
    _id: string;
    fullName: string;
    userName: string;
    avatar: string;
  };
}

const WatchLaterScreen = () => {
  const { isLoggedIn } = useAppSelector((state) => state.auth);
  const {
    data: watchLaterData,
    isLoading,
    isError,
    refetch,
  } = useGetWatchLaterQuery(null, { skip: !isLoggedIn });
  const [toggleWatchLater] = useToggleWatchLaterMutation();

  const videos: WatchLaterVideo[] = watchLaterData?.data || [];

  const handleRemove = async (videoId: string) => {
    try {
      await toggleWatchLater({ videoId, action: "remove" }).unwrap();
      toast.success("Removed from Watch Later");
      refetch();
    } catch (_err) {
      toast.error("Failed to remove video");
    }
  };

  return (
    <div className="flex flex-col max-h-screen">
      <PageHeader />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
        <Sidebar />
        <main className="px-4 py-6 overflow-x-hidden md:px-8">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center justify-center rounded-xl size-11 bg-[var(--brand-soft,rgba(14,165,233,0.12))] text-[var(--brand,#0ea5e9)]">
                <Clock size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Watch Later
                </h1>
                <p className="text-sm text-muted-foreground">
                  {videos.length} {videos.length === 1 ? "video" : "videos"}
                </p>
              </div>
            </div>

            {isLoading && (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 size={24} className="mr-2 animate-spin" />
                <span>Loading Watch Later...</span>
              </div>
            )}

            {!isLoading && isError && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-base font-medium text-red-500">
                  Failed to load Watch Later.
                </p>
                <Button
                  variant="outline"
                  onClick={() => refetch()}
                  className="mt-4 rounded-full"
                >
                  Retry
                </Button>
              </div>
            )}

            {!isLoading && !isError && videos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
                <Clock size={48} strokeWidth={1.25} className="mb-3" />
                <p className="text-lg font-medium text-foreground">
                  No videos saved yet
                </p>
                <p className="mt-1 text-sm">
                  Use the three-dot menu on any video and select &ldquo;Save to
                  Watch Later&rdquo;.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {videos.map((video) => (
                <div
                  key={video._id}
                  className="flex flex-col gap-4 p-3 transition-colors border rounded-2xl border-border bg-card sm:flex-row sm:items-start hover:bg-muted/40"
                >
                  <a
                    href={`/watch?v=${video._id}`}
                    className="relative block w-full sm:w-64 aspect-video shrink-0 overflow-hidden rounded-xl bg-muted"
                  >
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="object-cover w-full h-full"
                      loading="lazy"
                    />
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-xs font-medium text-white rounded bg-black/80">
                      {formatDuration(video.duration)}
                    </span>
                  </a>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <a
                      href={`/watch?v=${video._id}`}
                      className="text-base font-semibold leading-snug line-clamp-2 hover:text-[var(--brand,#0ea5e9)] transition-colors"
                    >
                      {video.title}
                    </a>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      {video.owner && (
                        <>
                          <a
                            href={`/user/${video.owner.userName}`}
                            className="hover:text-foreground"
                          >
                            {video.owner.fullName}
                          </a>
                          <span>•</span>
                        </>
                      )}
                      <span>{VIEW_FORMATTER.format(video.views)} {pluralize(video.views, "view")}</span>
                      <span>•</span>
                      <span>{formatTimeAgo(new Date(video.createdAt))}</span>
                    </div>
                    {video.description && (
                      <p className="pt-1 text-xs line-clamp-2 text-muted-foreground">
                        {video.description}
                      </p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemove(video._id)}
                    aria-label="Remove from Watch Later"
                    className="self-end text-muted-foreground hover:text-red-500 sm:self-start shrink-0 rounded-full"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default WatchLaterScreen;
