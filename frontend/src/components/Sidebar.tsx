import {
  ChevronDown,
  ChevronUp,
  CircleUserRound,
  Clapperboard,
  Clock,
  History,
  Home,
  ListVideo,
  PlaySquare,
  Repeat,
  ThumbsUp,
} from "lucide-react";

import { Children, ElementType, ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Button, { buttonStyles } from "./Button";
import { twMerge } from "tailwind-merge";
import { useGetUserSubscriptionsQuery } from "@/slices/subscriptionsApiSlice";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useSidebarContext } from "@/contexts/SidebarContext";
import { PageHeaderFirstSection } from "./PageHeader";
import { saveUserSubscriptions } from "@/slices/subscriptionsSlice";

type channelDetail = {
  _id: string;
  avatar: string;
  fullName: string;
  userName: string;
};

const Sidebar = () => {
  const location = useLocation();

  const currentPath = location.pathname + location.search;

  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const userId = user?._id;
  const redirectPath = encodeURIComponent(currentPath);

  const dispatch = useAppDispatch();
  const subscriptions = useAppSelector((state) => state.subscriptions);
  const rehydrated = useAppSelector(
    (state) => state.subscriptions._persist.rehydrated
  );

  const { data: fetchedSubscriptions } = useGetUserSubscriptionsQuery(userId, {
    skip: !isLoggedIn || !userId || (rehydrated && Object.keys(subscriptions).length > 1),
  });

  const { isLargeOpen, isSmallOpen, close } = useSidebarContext();

  useEffect(() => {
    if (fetchedSubscriptions) {
      dispatch(
        saveUserSubscriptions(fetchedSubscriptions?.data?.subscribedChannels)
      );
    }
  }, [fetchedSubscriptions?.data?.subscribedChannels]);

  return (
    <>
      <aside
        // Hidden on phones (the hamburger drawer covers navigation there) so
        // the icon rail doesn't take a quarter of the screen width.
        className={`sticky top-0 hidden sm:flex flex-col w-[84px] shrink-0 pb-4 ml-1 overflow-y-auto overflow-x-hidden ${
          isLargeOpen ? "lg:hidden" : "lg:flex"
        } scrollbar-hidden`}
      >
        <SmallSiderbarItem
          Icon={Home}
          url="/"
          title="Home"
          isActive={currentPath === "/"}
        />
        <SmallSiderbarItem
          Icon={Repeat}
          url="/shorts"
          title="Shorts"
          isActive={currentPath === "/shorts"}
        />
        <SmallSiderbarItem
          Icon={History}
          url="/history"
          title="History"
          isActive={currentPath === "/history"}
        />
        <SmallSiderbarItem
          Icon={ThumbsUp}
          url="/playlist?list=LL"
          title="Liked Videos"
          isActive={currentPath === "/playlist?list=LL"}
        />
        <SmallSiderbarItem
          Icon={ListVideo}
          url="/playlists"
          title="Playlists"
          isActive={currentPath === "/playlists"}
        />

        <SmallSiderbarItem
          Icon={Clapperboard}
          url="/subscriptions"
          title="Subscriptions"
          isActive={currentPath === "/subscriptions"}
        />
      </aside>
      {isSmallOpen && (
        <div
          onClick={close}
          className="lg:hidden fixed inset-0 z-[999] bg-black/50"
        />
      )}
      <aside
        className={`fixed top-0 left-0 bottom-0 flex-col w-56 gap-2 px-4 pb-4 overflow-y-auto lg:sticky lg:inset-auto scrollbar-hidden ${
          isLargeOpen ? "lg:flex" : "lg:hidden"
        } ${isSmallOpen ? "flex z-[999] bg-background max-h-screen shadow-xl" : "hidden"}`}
      >
        <div className="sticky top-0 p-2 px-2 pb-4 bg-background lg:hidden">
          <PageHeaderFirstSection />
        </div>
        <LargeSidebarSection>
          <LargeSidebarItem
            isActive={currentPath === "/"}
            Icon={Home}
            url="/"
            title="Home"
          />
          <LargeSidebarItem
            Icon={Repeat}
            url="/shorts"
            title="Shorts"
            isActive={currentPath === "/shorts"}
          />
          <LargeSidebarItem
            Icon={Clapperboard}
            url="/subscriptions"
            title="Subscriptions"
            isActive={currentPath === "/subscriptions"}
          />
        </LargeSidebarSection>
        <hr />

        <LargeSidebarSection title="You">
          {/* <LargeSidebarItem Icon={User} title="Your Channel" url="/library" /> */}
          <LargeSidebarItem
            Icon={History}
            title="History"
            url="/history"
            isActive={currentPath === "/history"}
          />
          <LargeSidebarItem
            Icon={ListVideo}
            title="Playlists"
            url="/playlists"
            isActive={currentPath === "/playlists"}
          />
          <LargeSidebarItem
            Icon={PlaySquare}
            title="Your Videos"
            url="/your-videos"
            isActive={currentPath === "/your-videos"}
          />
          <LargeSidebarItem
            Icon={Clock}
            title="Watch Later"
            url="/playlist?list=WL"
            isActive={currentPath === "/playlist?list=WL"}
          />
          <LargeSidebarItem
            Icon={ThumbsUp}
            title="Liked Videos"
            url="/playlist?list=LL"
            isActive={currentPath === "/playlist?list=LL"}
          />
        </LargeSidebarSection>
        <hr />

        {isLoggedIn ? (
          <LargeSidebarSection title="Subscriptions" visibleItemCount={3}>
            {subscriptions &&
              Object.values(subscriptions).length > 0 &&
              Object.values(subscriptions)
                .filter((channel) => typeof channel === "object" && channel._id) // Filter out invalid entries
                .map((channel: channelDetail) => {
                  return (
                    <LargeSidebarItem
                      key={channel._id}
                      Icon={channel.avatar}
                      title={channel.fullName}
                      url={`/user/${channel.userName}`}
                      isActive={currentPath === `/user/${channel.userName}`}
                    />
                  );
                })}
          </LargeSidebarSection>
        ) : (
          <div className="px-4 py-3 text-sm">
            <p className="text-muted-foreground">
              Sign in to like videos, comment, and subscribe.
            </p>
            <Link
              to={`/login?redirect=${redirectPath}`}
              className="inline-flex items-center gap-2 px-3 py-1.5 mt-3 text-sm font-medium border rounded-full text-sky-500 border-border hover:bg-sky-500/10 hover:text-sky-400"
            >
              <CircleUserRound size={18} />
              <span>Sign in</span>
            </Link>
          </div>
        )}

        <hr />

        {/* <LargeSidebarSection title="Explore">
          <LargeSidebarItem Icon={Flame} title="Trending" url="/trending" />
          <LargeSidebarItem
            Icon={ShoppingBag}
            title="Shopping"
            url="/shopping"
          />
          <LargeSidebarItem Icon={Music2} title="Music" url="/music" />
          <LargeSidebarItem Icon={Film} title="Movies & Tv" url="/music" />
          <LargeSidebarItem Icon={Radio} title="Live" url="/live" />
          <LargeSidebarItem Icon={Gamepad2} title="Gaming" url="/gaming" />
          <LargeSidebarItem Icon={Newspaper} title="News" url="/news" />
          <LargeSidebarItem Icon={Trophy} title="Sports" url="/sports" />
          <LargeSidebarItem Icon={Lightbulb} title="Learning" url="/learning" />
          <LargeSidebarItem
            Icon={Shirt}
            title="Fashion & Beauty"
            url="/fashion-beauty"
          />
          <LargeSidebarItem Icon={Podcast} title="Podcasts" url="/podcasts" />
        </LargeSidebarSection> */}
      </aside>
    </>
  );
};

type SmallSiderbarItemProps = {
  Icon: ElementType;
  title: string;
  url: string;
  isActive: boolean;
};

type LargeSiderbarItemProps = {
  Icon: ElementType | string;
  title: string;
  url: string;
  isActive?: boolean;
};

type LargeSiderbarSectionProps = {
  children: ReactNode;
  visibleItemCount?: number;
  title?: string;
};

const SmallSiderbarItem = ({
  Icon,
  title,
  url,
  isActive,
}: SmallSiderbarItemProps) => {
  return (
    <Link
      to={url}
      className={twMerge(
        buttonStyles({ variant: "ghost" }),
        `py-2 sm:py-4 px-0 sm:px-1 flex flex-col items-center rounded-lg gap-1 mt-1 ${
          isActive
            ? "font-bold dark:bg-gray-300 bg-neutral-100 hover:bg-secondary-marginal text-black"
            : undefined
        }`
      )}
    >
      <Icon className="size-4 sm:size-6" />
      <div className="text-[10px] text-center leading-tight whitespace-nowrap">
        {title}
      </div>
    </Link>
  );
};

const LargeSidebarSection = ({
  children,
  visibleItemCount = Number.POSITIVE_INFINITY,
  title,
}: LargeSiderbarSectionProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const childrenArray = Children.toArray(children).flat();
  const showExpandedButton = childrenArray.length > visibleItemCount;
  const visibleChildren = isExpanded
    ? childrenArray
    : childrenArray.slice(0, visibleItemCount);

  const ButtonIcon = isExpanded ? ChevronUp : ChevronDown;

  return (
    <div>
      {title && (
        <div className="mt-2 mb-1 ml-4 text-lg font-semibold tracking-wide text-secondary-marginal-dark dark:text-gray-50">
          {title}
        </div>
      )}
      {visibleChildren}
      {showExpandedButton && (
        <Button
          variant="ghost"
          className="flex items-center w-full gap-4 p-3 rounded-lg"
          onClick={() => setIsExpanded((prevVal) => !prevVal)}
        >
          <ButtonIcon className="size-6" />
          <div>{isExpanded ? "Show Less" : "Show More"}</div>
        </Button>
      )}
    </div>
  );
};

const LargeSidebarItem = ({
  Icon,
  title,
  url,
  isActive,
}: LargeSiderbarItemProps) => {
  return (
    <Link
      to={url}
      className={twMerge(
        buttonStyles({ variant: "ghost" }),
        `w-full flex items-center rounded-lg gap-4 p-3 mt-1 hover:bg-accent hover:text-accent-foreground ${
          isActive
            ? "font-bold dark:bg-gray-300 bg-neutral-100 hover:bg-secondary-marginal text-black hover:text-black"
            : undefined
        }`
      )}
    >
      {typeof Icon === "string" ? (
        <img
          src={Icon}
          className="object-cover object-center rounded-full size-6"
          alt="channel-image"
          loading="lazy"
        />
      ) : (
        <Icon className="size-6" />
      )}
      <div className="overflow-hidden whitespace-nowrap text-ellipsis">
        {title}
      </div>
    </Link>
  );
};

export default Sidebar;
