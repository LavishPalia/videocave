import { useState } from "react";
import { Link } from "react-router-dom";
import {
  EllipsisVertical,
  Globe,
  ListVideo,
  Loader2,
  Lock,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import AuthGateEmptyState from "@/components/AuthGateEmptyState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

  const [updatePlaylist, { isLoading: isUpdating }] =
    useUpdatePlaylistMutation();
  const [deletePlaylist] = useDeletePlaylistMutation();

  const [editingPlaylist, setEditingPlaylist] = useState<IPlaylist | null>(
    null
  );
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsPublic, setEditIsPublic] = useState(true);

  const openEditDialog = (playlist: IPlaylist) => {
    setEditingPlaylist(playlist);
    setEditName(playlist.name);
    setEditDescription(playlist.description || "");
    setEditIsPublic(playlist.isPublic !== false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlaylist) return;
    if (!editName.trim() || !editDescription.trim()) {
      toast.error("Name and description are required");
      return;
    }
    try {
      await updatePlaylist({
        playlistId: editingPlaylist._id,
        name: editName.trim(),
        description: editDescription.trim(),
        isPublic: editIsPublic,
      }).unwrap();
      toast.success("Playlist updated");
      setEditingPlaylist(null);
      refetch();
    } catch (_err) {
      toast.error("Failed to update playlist");
    }
  };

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
        <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-hidden">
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
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-hidden">
        <Sidebar />
        <div className="px-4 py-4 pb-6 overflow-auto md:px-8">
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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {playlists?.data?.map((playlist: IPlaylist) => {
                const validVideos = (playlist.videos || []).filter(
                  (v) => v && v._id
                );
                const firstVideo = validVideos[0];
                const isPublic = playlist.isPublic !== false;
                const watchUrl = firstVideo
                  ? `/watch?v=${firstVideo._id}&list=${playlist._id}`
                  : `/playlist?list=${playlist._id}`;
                return (
                  <div
                    key={playlist._id}
                    className="flex flex-col rounded-lg"
                  >
                    <Link to={watchUrl} className="block overflow-hidden rounded-xl bg-muted">
                      <img
                        src={firstVideo?.thumbnail || NoThumbnail}
                        alt={playlist.name}
                        className="object-cover w-full h-full aspect-video"
                        loading="lazy"
                      />
                    </Link>
                    <div className="relative py-2">
                      <Link to={watchUrl}>
                        <h2 className="text-base font-bold text-foreground line-clamp-2 max-w-[80%] hover:text-[var(--brand,#0ea5e9)] transition-colors">
                          {playlist.name}
                        </h2>
                      </Link>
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
                        <p className="text-xs text-muted-foreground">
                          updated {formatTimeAgo(new Date(playlist.updatedAt))}{" "}
                          •
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {validVideos.length}{" "}
                          {validVideos.length === 1 ? "video" : "videos"}
                        </p>
                      </div>

                      <a
                        href={`/playlist?list=${playlist._id}`}
                        className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                      >
                        View full playlist
                      </a>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-0 size-8"
                            aria-label="Playlist Options"
                          >
                            <EllipsisVertical size={18} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => openEditDialog(playlist)}
                            className="gap-2 cursor-pointer"
                          >
                            <Pencil size={15} />
                            <span>Edit playlist</span>
                          </DropdownMenuItem>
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

      {/* Edit Playlist Dialog */}
      <Dialog
        open={!!editingPlaylist}
        onOpenChange={(open) => {
          if (!open && !isUpdating) setEditingPlaylist(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit playlist</DialogTitle>
            <DialogDescription>
              Update your playlist name, description, and visibility.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-playlist-name">Name</Label>
              <Input
                id="edit-playlist-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Playlist name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-playlist-description">Description</Label>
              <Textarea
                id="edit-playlist-description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Playlist description"
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Visibility</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={editIsPublic}
                  onClick={() => setEditIsPublic(true)}
                  className={`flex items-center justify-center gap-1.5 py-2 text-sm rounded-lg border transition-colors ${
                    editIsPublic
                      ? "border-[var(--brand,#0ea5e9)] bg-[var(--brand-soft,rgba(14,165,233,0.12))] font-medium"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Globe size={15} />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  aria-pressed={!editIsPublic}
                  onClick={() => setEditIsPublic(false)}
                  className={`flex items-center justify-center gap-1.5 py-2 text-sm rounded-lg border transition-colors ${
                    !editIsPublic
                      ? "border-[var(--brand,#0ea5e9)] bg-[var(--brand-soft,rgba(14,165,233,0.12))] font-medium"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Lock size={15} />
                  <span>Private</span>
                </button>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingPlaylist(null)}
                disabled={isUpdating}
                className="px-4 py-2 text-sm rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating || !editName.trim() || !editDescription.trim()}
                className="px-4 py-2 text-sm text-white rounded-full bg-[var(--brand,#0ea5e9)] hover:bg-[var(--brand-hover,#0284c7)]"
              >
                {isUpdating ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 size={14} className="animate-spin" />
                    Saving...
                  </span>
                ) : (
                  "Save"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PlaylistsScreen;
