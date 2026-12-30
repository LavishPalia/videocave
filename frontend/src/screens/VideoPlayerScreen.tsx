import Button from "@/components/Button";
import CommentsSection from "@/components/CommentsSection";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import SuggestedVideos from "@/components/SuggestedVideos";
import { VIEW_FORMATTER } from "@/components/VideoGridItems";
import VideoPlayer from "@/components/VideoPlayer";

import {
  useGetAllVideosQuery,
  useGetVideoByIdQuery,
} from "@/slices/videoApiSlice";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useToggleVideoLikesMutation } from "@/slices/likesApiSlice";
import {
  Bell,
  BellRing,
  CheckCircle2,
  Download,
  Forward,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useToggleSubscriptionMutation } from "@/slices/subscriptionsApiSlice";
import { toast } from "react-toastify";
import { useGetPlaylistByIdQuery } from "@/slices/playlistApiSlice";
import CustomPlaylist from "@/components/CustomPlayList";
import { useGetCurrentUserQuery } from "@/slices/usersApiSlice";
import { saveUserSubscriptions } from "@/slices/subscriptionsSlice";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import SignInPopover from "@/components/SignInPopover";
import { pluralize } from "@/utils/pluralize";

const VideoPlayerScreen = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isTheater, setIsTheater] = useState(false);
  const videoId = searchParams.get("v") ?? "";
  const listParam = searchParams.get("list");
  const indexParam = Number(searchParams.get("index")) || 1;
  const queryParams = {
    list: listParam,
    index: indexParam,
  };

  const handleSelectVideoId = (nextId: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("v", nextId);
    setSearchParams(nextParams);
  };

  const {
    data: video,
    isLoading: isVideoLoading,
    isFetching: isFetchingVideo,
    refetch: refetchVideo,
  } = useGetVideoByIdQuery(videoId, { skip: !videoId });

  const [isDescriptionShown, setIsDescriptionShown] = useState(false);
  const [isLiked, setIsLiked] = useState(video?.data?.isLiked);
  const [isSubscribed, setIsSubscribed] = useState(video?.data?.isSubscribed);

  const [subscribersCount, setSubscribersCount] = useState<number>(
    video?.data?.subscribers
  );

  const dispatch = useAppDispatch();

  const { isLoggedIn } = useAppSelector((state) => state.auth);
  const { data: videos } = useGetAllVideosQuery({
    page: 1,
    limit: 50,
  });
  const { data: loggedInUser } = useGetCurrentUserQuery(null, {
    skip: !isLoggedIn,
  });

  const [toggleVideoLikes, { isLoading: isTogglingLike }] =
    useToggleVideoLikesMutation();
  const [toggleSubscription, { isLoading: isTogglingSubscription }] =
    useToggleSubscriptionMutation();

  useEffect(() => {
    if (video?.data?.isLiked !== undefined) {
      setIsLiked(video?.data?.isLiked);
    }
  }, [video]);

  useEffect(() => {
    if (video?.data?.isSubscribed !== undefined) {
      setIsSubscribed(video?.data?.isSubscribed);
    }

    if (video?.data?.subscribers !== undefined) {
      setSubscribersCount(video?.data?.subscribers);
    }
  }, [video]);

  const {
    data: playlist,
    // isLoading: isPlaylistLoading,
    // error: playlistError,
  } = useGetPlaylistByIdQuery(queryParams.list, {
    skip: !isLoggedIn || !queryParams.list,
  });

  const handleToggleLike = async () => {
    try {
      await toggleVideoLikes(videoId);
      setIsLiked((prev: boolean) => !prev);
      refetchVideo();
    } catch (error) {
      console.log(error);
    }
  };

  const handleToggleSubscription = async (userId: string) => {
    setIsSubscribed((prev: boolean) => !prev);
    setSubscribersCount((prev) => (isSubscribed ? prev - 1 : prev + 1));

    try {
      const response = await toggleSubscription(userId).unwrap();
      dispatch(saveUserSubscriptions(response.data));

      toast.success(`Subscription ${isSubscribed ? "removed" : "added"}!`);
    } catch (error) {
      setIsSubscribed((prev: boolean) => !prev);
      setSubscribersCount((prev) => (isSubscribed ? prev + 1 : prev - 1));

      toast.error("Failed to update subscription");
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard");
    } catch (_err) {
      toast.info(shareUrl);
    }
  };

  const handleDownload = async () => {
    const fileUrl = video?.data?.videoFile;
    if (!fileUrl) return;
    const safeTitle = (video?.data?.title || "videocave-video")
      .replace(/[^a-z0-9-_ ]/gi, "")
      .trim();
    try {
      toast.info("Starting download...");
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = `${safeTitle || "video"}.mp4`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (_err) {
      toast.error(
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Download failed — click here to open video
        </a>
      );
    }
  };

  return (
    <div className="flex flex-col max-h-screen">
      <PageHeader />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] xl:grid-cols-[auto,2fr,1fr] gap-4 h-[calc(100vh-64px)]">
        <Sidebar />
        {(!video || !video.data) && !(isVideoLoading || isFetchingVideo) ? (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="mt-4 text-3xl text-center">
              Sorry, the video you are looking for is not available.
            </p>
            <p className="mt-4 text-3xl text-center">
              Please check out our other videos.
            </p>
          </div>
        ) : (
          <div className="px-4 pt-5 pb-8 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none'] md:px-6">
            <div
              key={videoId}
              className={`w-full flex flex-col mx-auto relative group transition-all ${
                isTheater ? "max-w-[1400px]" : "max-w-[1000px]"
              }`}
            >
              <VideoPlayer
                isLoading={isVideoLoading}
                video={video?.data}
                isTheater={isTheater}
                onToggleTheater={() => setIsTheater((prev) => !prev)}
              />

              <div className="relative z-10 flex flex-col mt-3">
                <h1 className="text-lg font-bold leading-snug sm:text-xl line-clamp-2 text-foreground">
                  {video?.data?.title}
                </h1>

                {/* YouTube-style single-row Channel + Actions bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                  {/* Left: Avatar + Name/Subs + Subscribe pill all on one row */}
                  <div className="flex items-center min-w-0 gap-3">
                    <Link
                      to={`/user/${video?.data?.owner.userName}`}
                      className="flex-shrink-0"
                    >
                      <img
                        src={video?.data?.owner.avatar}
                        alt={video?.data?.owner.userName}
                        className="object-cover object-center rounded-full size-10"
                        loading="lazy"
                      />
                    </Link>
                    <div className="min-w-0 mr-2">
                      <span className="flex items-center gap-1.5">
                        <Link
                          to={`/user/${video?.data?.owner.userName}`}
                          className="text-sm font-semibold truncate sm:text-base hover:text-sky-500 transition-colors"
                        >
                          {video?.data?.owner.fullName}
                        </Link>
                        <CheckCircle2 size={13} className="flex-shrink-0 text-muted-foreground" />
                      </span>
                      <p className="text-xs text-muted-foreground">
                        {subscribersCount}{" "}
                        {subscribersCount === 1 ? "subscriber" : "subscribers"}
                      </p>
                    </div>

                    {(!isLoggedIn ||
                      loggedInUser?.data?._id !== video?.data.owner._id) &&
                      (isLoggedIn ? (
                        <Button
                          onClick={() =>
                            handleToggleSubscription(video?.data.owner._id)
                          }
                          className={`flex items-center gap-1.5 h-9 px-4 text-sm font-medium rounded-full flex-shrink-0 transition-colors ${
                            isSubscribed
                              ? "bg-muted text-foreground hover:bg-muted/80"
                              : "bg-foreground text-background hover:opacity-90"
                          }`}
                          disabled={isTogglingSubscription}
                        >
                          {isSubscribed ? (
                            <BellRing size={16} />
                          ) : (
                            <Bell size={16} />
                          )}
                          <span>
                            {isSubscribed ? "Subscribed" : "Subscribe"}
                          </span>
                        </Button>
                      ) : (
                        <SignInPopover
                          title="Want to subscribe to this channel?"
                          description="Sign in to subscribe to this channel."
                        >
                          <Button className="flex items-center flex-shrink-0 h-9 gap-1.5 px-4 text-sm font-medium rounded-full bg-foreground text-background hover:opacity-90">
                            <Bell size={16} />
                            <span>Subscribe</span>
                          </Button>
                        </SignInPopover>
                      ))}
                  </div>

                  {/* Right: Action pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center rounded-full bg-muted/90 dark:bg-zinc-800/90">
                      {isLoggedIn ? (
                        <Button
                          variant="ghost"
                          className="flex items-center h-9 gap-1.5 px-3.5 text-sm font-medium rounded-full rounded-r-none hover:bg-black/10 dark:hover:bg-white/10"
                          onClick={handleToggleLike}
                          disabled={isTogglingLike}
                        >
                          {isLiked ? (
                            <ThumbsUp size={18} className="text-sky-500 fill-sky-500" />
                          ) : (
                            <ThumbsUp size={18} />
                          )}
                          <span>{video?.data?.likes}</span>
                        </Button>
                      ) : (
                        <SignInPopover
                          title="Like this video?"
                          description="Sign in to make your opinion count."
                        >
                          <Button
                            variant="ghost"
                            className="flex items-center h-9 gap-1.5 px-3.5 text-sm font-medium rounded-full rounded-r-none hover:bg-black/10 dark:hover:bg-white/10"
                          >
                            <ThumbsUp size={18} />
                            <span>{video?.data?.likes}</span>
                          </Button>
                        </SignInPopover>
                      )}

                      <div className="w-px h-5 bg-border" />

                      {isLoggedIn ? (
                        <Button
                          variant="ghost"
                          className="flex items-center h-9 px-3 rounded-full rounded-l-none hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <ThumbsDown size={18} />
                        </Button>
                      ) : (
                        <SignInPopover
                          title="Don't like this video?"
                          description="Sign in to make your opinion count."
                        >
                          <Button
                            variant="ghost"
                            className="flex items-center h-9 px-3 rounded-full rounded-l-none hover:bg-black/10 dark:hover:bg-white/10"
                          >
                            <ThumbsDown size={18} />
                          </Button>
                        </SignInPopover>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      onClick={handleShare}
                      className="flex items-center justify-center h-9 gap-1.5 px-3.5 text-sm font-medium rounded-full bg-muted/90 dark:bg-zinc-800/90 hover:bg-black/10 dark:hover:bg-white/10"
                    >
                      <Forward size={18} />
                      <span className="hidden sm:inline">Share</span>
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={handleDownload}
                      className="flex items-center justify-center h-9 gap-1.5 px-3.5 text-sm font-medium rounded-full bg-muted/90 dark:bg-zinc-800/90 hover:bg-black/10 dark:hover:bg-white/10"
                    >
                      <Download size={18} />
                      <span className="hidden sm:inline">Download</span>
                    </Button>
                  </div>
                </div>

                {/* Clean YouTube-style Description Card */}
                <div className="p-3.5 my-4 text-sm transition-colors rounded-xl bg-muted/70 dark:bg-zinc-900/85 hover:bg-muted dark:hover:bg-zinc-800/80">
                  <p className="font-semibold text-foreground">
                    {VIEW_FORMATTER.format(video?.data?.views)} {pluralize(video?.data?.views, "view")} •{" "}
                    {formatTimeAgo(new Date(video?.data?.createdAt))}
                  </p>
                  <p
                    className={`mt-1.5 leading-relaxed whitespace-pre-wrap text-foreground/90 ${
                      isDescriptionShown ? "" : "line-clamp-2 cursor-pointer"
                    }`}
                    onClick={() => setIsDescriptionShown(true)}
                  >
                    {video?.data?.description}
                  </p>

                  {video?.data?.description && (
                    <button
                      type="button"
                      onClick={() =>
                        setIsDescriptionShown((descShown) => !descShown)
                      }
                      className="mt-2 font-semibold text-foreground hover:opacity-80"
                    >
                      {isDescriptionShown ? "Show less" : "...more"}
                    </button>
                  )}
                </div>

                <CommentsSection videoId={videoId} />
              </div>
              <div className="block mt-4 xl:hidden">
                {playlist && (
                  <CustomPlaylist
                    playlist={playlist}
                    queryParams={{ index: Number(queryParams.index) }}
                  />
                )}
                <SuggestedVideos
            videos={videos}
            currentVideoId={videoId}
            setVideoId={handleSelectVideoId}
          />
              </div>
            </div>
          </div>
        )}

        <div className="hidden overflow-y-auto xl:block">
          {playlist && (
            <CustomPlaylist
              playlist={playlist}
              queryParams={{ index: Number(queryParams.index) }}
            />
          )}
          <SuggestedVideos
            videos={videos}
            currentVideoId={videoId}
            setVideoId={handleSelectVideoId}
          />
        </div>
      </div>
    </div>
  );
};

export default VideoPlayerScreen;
