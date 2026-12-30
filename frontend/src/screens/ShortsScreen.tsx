import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import { useGetShortsQuery } from "@/slices/videoApiSlice";
import { useToggleVideoLikesMutation } from "@/slices/likesApiSlice";
import { useAppSelector } from "@/app/hooks";

interface ShortItem {
  _id: string;
  title: string;
  videoFile: string;
  thumbnail: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  owner?: {
    _id: string;
    fullName: string;
    userName: string;
    avatar: string;
  };
}

interface ShortCardProps {
  short: ShortItem;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleLike: (id: string) => void;
  isLoggedIn: boolean;
}

const ShortCard = ({
  short,
  isActive,
  isMuted,
  onToggleMute,
  onToggleLike,
  isLoggedIn,
}: ShortCardProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isActive) {
      el.play().catch(() => {});
    } else {
      el.pause();
      el.currentTime = 0;
    }
  }, [isActive]);

  const handleVideoClick = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/watch?v=${short._id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="snap-center flex items-center justify-center w-full h-full py-2 sm:py-4 shrink-0">
      <div className="relative flex items-end gap-3 h-full max-h-[82vh]">
        {/* Vertical video frame */}
        <div className="relative h-full aspect-[9/16] max-w-[92vw] rounded-2xl overflow-hidden bg-black shadow-2xl">
          <video
            ref={videoRef}
            src={short.videoFile}
            poster={short.thumbnail}
            muted={isMuted}
            loop
            playsInline
            onClick={handleVideoClick}
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Mute toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="absolute top-3 right-3 p-2 rounded-full bg-black/55 text-white hover:bg-black/75 transition-colors"
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Bottom metadata overlay */}
          <div className="absolute inset-x-0 bottom-0 p-4 pt-14 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
            <Link
              to={short.owner?.userName ? `/user/${short.owner.userName}` : "/"}
              className="flex items-center gap-2 mb-2 w-fit"
            >
              {short.owner?.avatar && (
                <img
                  src={short.owner.avatar}
                  alt={short.owner.fullName}
                  className="size-8 rounded-full object-cover border border-white/25"
                />
              )}
              <span className="text-sm font-semibold hover:underline">
                @{short.owner?.userName ?? "creator"}
              </span>
            </Link>
            <p className="text-sm font-medium line-clamp-2">{short.title}</p>
          </div>
        </div>

        {/* Right action column */}
        <div className="flex flex-col items-center gap-4 pb-4">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                toast.info("Sign in to like Shorts");
                return;
              }
              onToggleLike(short._id);
            }}
            aria-label="Like short"
            className="flex flex-col items-center gap-1"
          >
            <span
              className={`flex items-center justify-center size-11 rounded-full transition-colors ${
                short.isLiked
                  ? "bg-sky-500 text-white"
                  : "bg-secondary text-foreground hover:bg-secondary/80"
              }`}
            >
              <ThumbsUp size={20} className={short.isLiked ? "fill-current" : ""} />
            </span>
            <span className="text-xs font-medium text-foreground">
              {short.likesCount}
            </span>
          </button>

          <Link
            to={`/watch?v=${short._id}`}
            aria-label="View comments"
            className="flex flex-col items-center gap-1"
          >
            <span className="flex items-center justify-center size-11 rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors">
              <MessageSquare size={20} />
            </span>
            <span className="text-xs font-medium text-foreground">
              {short.commentsCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share short"
            className="flex flex-col items-center gap-1"
          >
            <span className="flex items-center justify-center size-11 rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors">
              <Share2 size={20} />
            </span>
            <span className="text-xs font-medium text-foreground">Share</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const ShortsScreen = () => {
  const { isLoggedIn } = useAppSelector((state) => state.auth);
  const { data, isLoading } = useGetShortsQuery({ page: 1, limit: 20 });
  const [toggleLike] = useToggleVideoLikesMutation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const shorts: ShortItem[] = data?.data?.shorts ?? [];

  const handleScroll = () => {
    const container = feedRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < shorts.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToShort = (index: number) => {
    const container = feedRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(shorts.length - 1, index));
    container.scrollTo({
      top: clamped * container.clientHeight,
      behavior: "smooth",
    });
    setActiveIndex(clamped);
  };

  return (
    <section className="flex flex-col h-screen overflow-hidden">
      <PageHeader />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-hidden relative">
        <Sidebar />
        <div className="relative h-full overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 size={36} className="animate-spin text-sky-500" />
            </div>
          ) : shorts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
              <p className="text-xl font-semibold text-foreground">
                No Shorts yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Upload a vertical video under 60 seconds to appear here.
              </p>
            </div>
          ) : (
            <>
              <div
                ref={feedRef}
                onScroll={handleScroll}
                className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hidden"
              >
                {shorts.map((short, idx) => (
                  <ShortCard
                    key={short._id}
                    short={short}
                    isActive={idx === activeIndex}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted((prev) => !prev)}
                    onToggleLike={(id) => toggleLike(id)}
                    isLoggedIn={isLoggedIn}
                  />
                ))}
              </div>

              {/* Desktop up/down navigation buttons */}
              <div className="hidden md:flex flex-col gap-2 absolute right-6 top-1/2 -translate-y-1/2">
                <button
                  type="button"
                  onClick={() => scrollToShort(activeIndex - 1)}
                  disabled={activeIndex === 0}
                  aria-label="Previous Short"
                  className="p-2.5 rounded-full bg-secondary hover:bg-secondary/80 disabled:opacity-35 transition-colors"
                >
                  <ChevronUp size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToShort(activeIndex + 1)}
                  disabled={activeIndex >= shorts.length - 1}
                  aria-label="Next Short"
                  className="p-2.5 rounded-full bg-secondary hover:bg-secondary/80 disabled:opacity-35 transition-colors"
                >
                  <ChevronDown size={20} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default ShortsScreen;
