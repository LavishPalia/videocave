import { Loader2, PlaySquare, Trash2 } from "lucide-react";
import AuthGateEmptyState from "@/components/AuthGateEmptyState";
import CommunityPosts from "@/components/CommunityPosts";
import ChannelPlaylists from "@/components/ChannelPlaylists";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";

import Button from "@/components/Button";
import {
  useDeleteVideoMutation,
  useGetVideosDataByChannelQuery,
  useTogglePublishStatusMutation,
} from "@/slices/videoApiSlice";
import { VIEW_FORMATTER } from "@/components/VideoGridItems";
import { useAppSelector } from "@/app/hooks";
import { useState } from "react";
import { extractDate } from "@/utils/extractDate";
import { RiDraftLine } from "react-icons/ri";
import { BiTask } from "react-icons/bi";
import { VideoUploadModel } from "@/components/VideoUploadModal";
import StepwiseUpload from "@/components/upload/StepwiseUpload";
import NoThumbnail from "@/assets/no_thumbnail.png";
import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ChannelVideo {
  thumbnail: string;
  title: string;
  duration: number;
  likes: number;
  videoFile: string;
  description: string;
  comments: number;
  isPublished: boolean;
  _id: string;
  views: number | bigint;
  createdAt: Date;
}

const ChannelContent = () => {
  const [activeTab, setActiveTab] = useState("Videos");
  const [videoToDelete, setVideoToDelete] = useState<ChannelVideo | null>(null);
  const [togglingVideoIds, setTogglingVideoIds] = useState<Set<string>>(
    new Set()
  );

  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const channelId = user?._id;

  const {
    data: videos,
    isLoading: isVideosLoading,
    refetch,
  } = useGetVideosDataByChannelQuery(channelId, {
    skip: !isLoggedIn || !channelId,
  });

  const [deleteVideo, { isLoading: isDeletingVideo }] =
    useDeleteVideoMutation();
  const [togglePublishStatus] = useTogglePublishStatusMutation();

  const noVideosFound = videos?.data?.length === 0;

  const handleTogglePublish = async (video: ChannelVideo) => {
    setTogglingVideoIds((prev) => new Set(prev).add(video._id));
    try {
      const response = await togglePublishStatus(video._id).unwrap();
      const updatedPublished =
        typeof response?.data?.isPublished === "boolean"
          ? response.data.isPublished
          : !video.isPublished;
      await refetch();
      toast.success(
        updatedPublished ? "Video published" : "Video moved to Draft"
      );
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to update visibility");
    } finally {
      setTogglingVideoIds((prev) => {
        const next = new Set(prev);
        next.delete(video._id);
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!videoToDelete) return;
    try {
      await deleteVideo(videoToDelete._id).unwrap();
      toast.success("Video deleted");
      setVideoToDelete(null);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to delete video");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col max-h-screen">
        <PageHeader />
        <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
          <Sidebar />
          <AuthGateEmptyState
            icon={<PlaySquare size={88} strokeWidth={1.25} />}
            title="Manage your content"
            description="Sign in to upload and manage your videos."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-h-screen">
      <PageHeader />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
        <Sidebar />
        <div className="px-4 pb-4 overflow-x-hidden md:px-8">
          <div className="px-2 pb-4 overflow-x-hidden md:px-8">
            <h1 className="text-3xl font-bold">Channel Content</h1>

            <div className="flex justify-center gap-4 mt-8 sm:justify-start md:gap-6">
              {(["Videos", "Playlists", "Community"] as const).map((tab) => (
                <Button
                  key={tab}
                  variant="ghost"
                  className={`dark:hover:bg-transparent tracking-wider p-0 relative ${
                    activeTab === tab
                      ? "text-foreground font-bold"
                      : "text-muted-foreground"
                  }`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                  {activeTab === tab && (
                    <span className="absolute -bottom-2 left-0 bg-foreground h-0.5 w-full" />
                  )}
                </Button>
              ))}
            </div>

            <hr className="mt-2" />

            {activeTab === "Videos" && (
              <div>
                {isVideosLoading && (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 size={28} className="animate-spin" />
                    &nbsp;<p className="text-lg">Loading videos...</p>
                  </div>
                )}

                <div className="grid grid-cols-8 gap-4 py-2 text-sm font-semibold text-center border-b text-muted-foreground border-border">
                  <span className="col-span-3 text-left">Video</span>
                  <span>Visibility</span>
                  <span>Date</span>
                  <span>Views</span>
                  <span>Comments</span>
                  <span>Likes</span>
                </div>

                {noVideosFound && (
                  <div className="flex flex-col items-center justify-center space-y-2 min-h-48">
                    <p>This channel has not created any content yet.</p>
                    <p className="mt-2 text-2xl">
                      Start by uploading your first video and see them come to
                      life here.
                    </p>

                    <VideoUploadModel />
                  </div>
                )}

                {videos?.data?.map((video: ChannelVideo) => (
                  <div
                    className="grid items-center grid-cols-8 gap-4 py-2.5 text-sm border-b border-border/50"
                    key={video._id}
                  >
                    {/* Video */}
                    <section className="flex items-start col-span-3 gap-4 min-w-0">
                      <a
                        href={`/watch?v=${video._id}`}
                        className="flex-shrink-0"
                      >
                        <img
                          src={video.thumbnail || NoThumbnail}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = NoThumbnail;
                          }}
                          alt={video.title}
                          className="object-cover object-center rounded-lg w-28 aspect-video"
                          loading="lazy"
                        />
                      </a>

                      <div className="min-w-0 space-y-1">
                        <a
                          href={`/watch?v=${video._id}`}
                          className="block max-w-full text-sm font-medium line-clamp-1 md:max-w-[224px] hover:text-[var(--brand,#0ea5e9)] transition-colors"
                        >
                          {video.title}
                        </a>

                        <div className="flex items-center gap-1">
                          <StepwiseUpload
                            key={`${video._id}-${video.isPublished}`}
                            initialStep={2}
                            type="Edit"
                            editData={{
                              ...video,
                              visibility: video.isPublished
                                ? "public"
                                : "private",
                            }}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Delete video"
                            onClick={() => setVideoToDelete(video)}
                            className="size-8 text-muted-foreground hover:text-red-500"
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </div>
                    </section>

                    {/* Visibility Toggle */}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        disabled={togglingVideoIds.has(video._id)}
                        onClick={() => handleTogglePublish(video)}
                        title="Click to toggle visibility"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
                          video.isPublished
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                            : "border-border bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {togglingVideoIds.has(video._id) ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : video.isPublished ? (
                          <BiTask size={13} />
                        ) : (
                          <RiDraftLine size={13} />
                        )}
                        <span>{video.isPublished ? "Public" : "Draft"}</span>
                      </button>
                    </div>

                    {/* Date */}
                    <div className="text-center text-muted-foreground">
                      {extractDate(video.createdAt)}
                    </div>

                    {/* Views */}
                    <div className="text-base text-center">
                      {VIEW_FORMATTER.format(video.views)}
                    </div>

                    {/* Comments */}
                    <div className="text-base text-center">
                      {VIEW_FORMATTER.format(video.comments)}
                    </div>

                    {/* Likes */}
                    <div className="text-base text-center">
                      {VIEW_FORMATTER.format(video.likes)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "Playlists" && channelId && (
              <ChannelPlaylists channelId={channelId} isOwner={true} />
            )}

            {activeTab === "Community" && channelId && (
              <CommunityPosts channelId={channelId} isOwner={true} />
            )}
          </div>
        </div>
      </div>

      {/* Delete Video Confirmation Dialog */}
      <Dialog
        open={!!videoToDelete}
        onOpenChange={(open) => {
          if (!open) setVideoToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete video</DialogTitle>
            <DialogDescription>
              Permanently delete &ldquo;{videoToDelete?.title}&rdquo;? This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => setVideoToDelete(null)}
              disabled={isDeletingVideo}
              className="px-4 py-2 text-sm rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={isDeletingVideo}
              className="px-4 py-2 text-sm text-white bg-red-600 rounded-full hover:bg-red-700"
            >
              {isDeletingVideo ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin" />
                  Deleting...
                </span>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChannelContent;
