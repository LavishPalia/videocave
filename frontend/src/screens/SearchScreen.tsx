import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";

import { useSearchVideosAndChannelsQuery } from "@/slices/videoApiSlice";
import { formatDuration } from "@/utils/formatDuration";
import { VIEW_FORMATTER } from "@/components/VideoGridItems";
import { FaCircleCheck } from "react-icons/fa6";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import { Button } from "@/components/ui/button";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, BellRing } from "lucide-react";
import { useToggleSubscriptionMutation } from "@/slices/subscriptionsApiSlice";
import { toast } from "react-toastify";
import { saveUserSubscriptions } from "@/slices/subscriptionsSlice";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import SignInPopover from "@/components/SignInPopover";
import { pluralize } from "@/utils/pluralize";

interface IVideo {
  _id: string;
  title: string;
  thumbnail: string;
  duration: number;
  description: string;
  views: number;
  createdAt: string;
  owner: {
    userName: string;
    fullName: string;
    avatar: string;
  };
}

interface IChannel {
  _id: string;
  userName: string;
  fullName: string;
  avatar: string;
  subscriberCount: number;
  isSubscribedByCurrentUser: boolean;
}

const SearchScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  // The URL is the single source of truth for the query; RTK Query refetches
  // automatically when it changes.
  const query = (
    new URLSearchParams(location.search).get("query") ?? ""
  ).trim();

  const {
    data: result,
    isLoading,
    isError,
    refetch,
  } = useSearchVideosAndChannelsQuery(query, {
    skip: !query,
  });

  const [toggleSubscription, { isLoading: isTogglingSubscription }] =
    useToggleSubscriptionMutation();

  const handleToggleSubscription = async (channelId: string) => {
    try {
      const response = await toggleSubscription(channelId).unwrap();

      dispatch(saveUserSubscriptions(response.data));
      if (query) refetch();

      if (response.success) {
        if (response.message === "Subscription removed successfully")
          toast.success(`Subscription removed`);
        else toast.success(`Subscription Added`);
      }
    } catch (error) {
      console.error("Failed to toggle subscription:", error);
    }
  };

  const handleNewSearch = (newQuery: string) => {
    if (newQuery.trim()) {
      navigate(`/results?query=${encodeURIComponent(newQuery.trim())}`);
    }
  };

  const renderChannel = (channel: IChannel) => (
    <div className="flex justify-around">
      <img
        src={channel.avatar}
        alt={channel.fullName}
        className="object-cover object-center rounded-full w-36 aspect-square"
      />

      <a href={`/user/${channel.userName}`} className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <p className="text-xl tracking-wide">{channel.fullName}</p>
          <FaCircleCheck className="size-2 md:size-4" />
        </div>

        <div className="flex gap-1 text-[13px] text-secondary-marginal-text">
          <p className="">@{channel.userName} • </p>
          <p>{channel.subscriberCount} {pluralize(channel.subscriberCount, "Subscriber")}</p>
        </div>
      </a>
      {/* <p className="text-sm text-gray-600">
        {channel.subscriberCount} subscribers
      </p> */}

      {isLoggedIn ? (
        <Button
          onClick={() => handleToggleSubscription(channel._id)}
          className="flex items-center justify-center w-full gap-3 px-6 mt-2 text-lg text-gray-200 dark:bg-gray-800 rounded-3xl sm:w-max sm:mt-0"
          disabled={isTogglingSubscription}
        >
          {channel.isSubscribedByCurrentUser ? (
            <BellRing size={20} />
          ) : (
            <Bell size={20} />
          )}
          <span>
            {channel.isSubscribedByCurrentUser ? "Subscribed" : "Subscribe"}
          </span>
        </Button>
      ) : (
        <SignInPopover
          title="Want to subscribe to this channel?"
          description="Sign in to subscribe to this channel."
          align="end"
        >
          <Button className="flex items-center justify-center w-full gap-3 px-6 mt-2 text-lg text-gray-200 dark:bg-gray-800 rounded-3xl sm:w-max sm:mt-0">
            <Bell size={20} />
            <span>Subscribe</span>
          </Button>
        </SignInPopover>
      )}
    </div>
  );

  const renderChannelVideos = (videos: IVideo[], channel: IChannel) =>
    videos.map((video: IVideo) => (
      <div
        key={video._id}
        className="flex flex-col gap-4 p-4 rounded shadow-sm sm:flex-row hover:shadow-md min-w-0"
      >
        <a
          href={`/watch?v=${video._id}`}
          className="relative block w-full sm:w-[320px] lg:w-[400px] aspect-video shrink-0"
        >
          <img
            src={video.thumbnail}
            alt={video.title}
            className="block w-full h-full object-cover transition-[border-radius] duration-200 rounded-xl"
            loading="lazy"
          />
          <div className="absolute bottom-2 right-2 bg-secondary-marginal-dark bg-opacity-90 text-white font-semibold text-xs md:text-sm px-1.5 py-0.5 rounded">
            {formatDuration(video.duration)}
          </div>
        </a>

        <div className="flex flex-col flex-1 min-w-0 gap-1">
          <a
            href={`/watch?v=${video._id}`}
            className="text-base font-medium break-words md:text-xl line-clamp-2"
          >
            {video.title}
          </a>

          <div className="flex flex-wrap text-sm text-secondary-marginal-text">
            <span>{VIEW_FORMATTER.format(video.views)} {pluralize(video.views, "View")}</span>
            <span className="mx-1">•</span>
            <span>{formatTimeAgo(new Date(video.createdAt))}</span>
          </div>

          <a
            href={`/user/${video.owner?.userName || channel.userName}`}
            className="flex items-center gap-2 mt-1 text-secondary-marginal-text"
          >
            <img
              src={video.owner?.avatar || channel.avatar}
              alt={video.owner?.fullName || channel.fullName}
              className="object-cover object-center rounded-full size-7 shrink-0"
            />
            <p className="truncate">{video.owner?.fullName || channel.fullName}</p>
            <FaCircleCheck className="size-3 shrink-0" />
          </a>
          <div className="mt-2 text-xs break-words line-clamp-2 md:text-sm text-secondary-marginal-text">
            {video.description}
          </div>
        </div>
      </div>
    ));

  const renderVideos = (videos: IVideo[]) =>
    videos.map((video: IVideo) => (
      <div
        key={video._id}
        className="flex flex-col gap-4 p-4 rounded shadow-sm sm:flex-row hover:shadow-md min-w-0"
      >
        <a
          href={`/watch?v=${video._id}`}
          className="relative block w-full sm:w-[320px] lg:w-[400px] aspect-video shrink-0"
        >
          <img
            src={video.thumbnail}
            alt={video.title}
            className="block w-full h-full object-cover transition-[border-radius] duration-200 rounded-xl"
            loading="lazy"
          />
          <div className="absolute bottom-2 right-2 bg-secondary-marginal-dark bg-opacity-90 text-white font-semibold text-xs md:text-sm px-1.5 py-0.5 rounded">
            {formatDuration(video.duration)}
          </div>
        </a>

        <div className="flex flex-col flex-1 min-w-0 gap-1">
          <a
            href={`/watch?v=${video._id}`}
            className="text-base font-medium break-words md:text-xl line-clamp-2"
          >
            {video.title}
          </a>

          <div className="flex flex-wrap text-sm text-secondary-marginal-text">
            <span>{VIEW_FORMATTER.format(video.views)} {pluralize(video.views, "View")}</span>
            <span className="mx-1">•</span>
            <span>{formatTimeAgo(new Date(video.createdAt))}</span>
          </div>

          <a
            href={`/user/${video.owner?.userName}`}
            className="flex items-center gap-2 mt-1 text-secondary-marginal-text"
          >
            <img
              src={video.owner?.avatar}
              alt={video.owner?.fullName}
              className="object-cover object-center rounded-full size-7 shrink-0"
            />
            <p className="truncate">{video.owner?.fullName}</p>
            <FaCircleCheck className="size-3 shrink-0" />
          </a>
          <div className="mt-2 text-xs break-words line-clamp-2 md:text-sm text-secondary-marginal-text">
            {video.description}
          </div>
        </div>
      </div>
    ));

  const renderContent = () => {
    if (!query) {
      return (
        <div className="flex items-center justify-center h-full">
          <p>Type something in the search box to find videos and channels.</p>
        </div>
      );
    }

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-full">
          <p>Loading...</p>
        </div>
      );
    }

    if (isError) {
      return (
        <div className="flex items-center justify-center h-full">
          <p>Something went wrong. Please try again later.</p>
        </div>
      );
    }

    if (
      !result?.data?.channel &&
      (!result?.data?.videos || result.data.videos.length === 0)
    ) {
      return (
        <div className="flex items-center justify-center h-full">
          <p>No results found for "{query}".</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {result.data.channel && (
          <div>
            {renderChannel(result.data.channel)}
            <hr className="mt-3" />
          </div>
        )}
        {result.data.channel?.latestVideos.length > 0 && (
          <div>
            <div className="flex flex-col">
              <h1 className="py-1 pl-4 text-2xl font-bold">
                Latest from {result.data.channel.fullName}
              </h1>
              {renderChannelVideos(
                result.data.channel.latestVideos,
                result.data.channel
              )}
            </div>

            <hr />
          </div>
        )}

        {result.data.videos?.length > 0 && (
          <div>
            <div className="flex flex-col">
              {renderVideos(result.data.videos)}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col max-h-screen" key={query}>
      <PageHeader onSearch={handleNewSearch} />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
        <Sidebar />
        <div className="min-w-0 px-4 pt-2 pb-4 overflow-x-hidden md:px-8">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default SearchScreen;
