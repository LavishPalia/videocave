import { Clock, EllipsisVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RiPlayList2Line, RiShareForwardLine } from "react-icons/ri";
import CreatePlaylist from "../CreatePlaylist";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import NewPlaylist from "../NewPlaylist";
import { useAppSelector } from "@/app/hooks";
import { useToggleWatchLaterMutation } from "@/slices/usersApiSlice";
import { toast } from "react-toastify";

interface VideoOptionsMenuProps {
  videoId: string;
  listId?: string;
  playlistName?: string;
  onDeleteVideoFromPlaylist?: (videoId: string) => void;
}

const VideoOptionsMenu = ({
  videoId,
  listId,
  playlistName,
  onDeleteVideoFromPlaylist,
}: VideoOptionsMenuProps) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);
  const { isLoggedIn } = useAppSelector((state) => state.auth);
  const [toggleWatchLater] = useToggleWatchLaterMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = encodeURIComponent(location.pathname + location.search);

  const handleWatchLaterClick = async () => {
    if (!isLoggedIn) {
      setShowSignInPrompt(true);
      return;
    }
    try {
      const response = await toggleWatchLater({
        videoId,
        action: "add",
      }).unwrap();
      toast.success(response?.message || "Saved to Watch Later");
      setDropdownOpen(false);
    } catch (_err) {
      toast.error("Failed to update Watch Later");
    }
  };

  const handleShareClick = async () => {
    const shareUrl = `${window.location.origin}/watch?v=${videoId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard");
    } catch (_err) {
      toast.info(shareUrl);
    }
    setDropdownOpen(false);
  };

  const [dialogState, setDialogState] = useState<"none" | "create" | "new">(
    "none"
  );

  const openCreatePlaylist = () => setDialogState("create");
  const openNewPlaylist = () => setDialogState("new");
  const closeDialogs = () => setDialogState("none");

  const handleSaveClick = () => {
    if (!isLoggedIn) {
      setShowSignInPrompt(true);
      return;
    }
    openCreatePlaylist();
    setDropdownOpen(false); // Close the dropdown
  };

  return (
    <>
      <DropdownMenu
        open={dropdownOpen}
        onOpenChange={(open) => {
          setDropdownOpen(open);
          if (!open) setShowSignInPrompt(false);
        }}
      >
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Video options"
            className="absolute top-0 -right-4 md:right-0"
          >
            <EllipsisVertical className="size-5 md:size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64 p-2 bg-[#202021]">
          {showSignInPrompt ? (
            <div className="p-3 text-center">
              <p className="text-sm font-semibold">
                Want to watch this again later?
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sign in to add this video to a playlist.
              </p>
              <Button
                onClick={() => navigate(`/login?redirect=${redirectPath}`)}
                className="w-full mt-3 rounded-full font-semibold"
                size="sm"
              >
                Sign in
              </Button>
            </div>
          ) : (
            <DropdownMenuGroup className="space-y-1">
              <DropdownMenuItem
                className="flex items-center justify-start gap-2 p-2 rounded-md cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  handleWatchLaterClick();
                }}
              >
                <Clock size={20} />
                <span className="text-[16px]">Save to Watch Later</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center justify-start gap-2 p-2 rounded-md cursor-pointer"
                onSelect={(e) => {
                  if (!isLoggedIn) e.preventDefault();
                  handleSaveClick();
                }}
              >
                <RiPlayList2Line size={20} />
                <span className="text-[16px]">Save to Playlist</span>
              </DropdownMenuItem>
              {listId && playlistName && (
                <DropdownMenuItem
                  className="flex items-center justify-start gap-2 p-2 rounded-md cursor-pointer"
                  onSelect={() => {
                    if (onDeleteVideoFromPlaylist) {
                      onDeleteVideoFromPlaylist(videoId);
                    }
                    setDropdownOpen(false);
                  }}
                >
                  <Trash2 size={20} />
                  <span className="text-[16px]">Remove from {playlistName}</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="flex items-center justify-start gap-2 p-2 rounded-md cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  handleShareClick();
                }}
              >
                <RiShareForwardLine size={20} />
                <span className="text-[16px]">Share</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {dialogState === "create" && (
        <CreatePlaylist
          videoId={videoId}
          close={closeDialogs} // Pass the close function
          openNew={openNewPlaylist}
        />
      )}

      {
        // New playlist dialog
        dialogState === "new" && (
          <NewPlaylist close={closeDialogs} videoId={videoId} />
        )
      }
    </>
  );
};

export default React.memo(VideoOptionsMenu);
