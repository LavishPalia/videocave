import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Check,
  EllipsisVertical,
  ImagePlus,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  ThumbsUp,
  Trash2,
  Video as VideoIcon,
  X,
} from "lucide-react";
import { toast } from "react-toastify";

import { useAppSelector } from "@/app/hooks";
import {
  useCreateTweetMutation,
  useDeleteTweetMutation,
  useGetUserTweetsQuery,
  useUpdateTweetMutation,
  useVotePollMutation,
} from "@/slices/tweetsApiSlice";
import { useToggleTweetLikeMutation } from "@/slices/likesApiSlice";
import { useGetPublishedVideosByChannelQuery } from "@/slices/videoApiSlice";
import { formatDuration } from "@/utils/formatDuration";
import { VIEW_FORMATTER } from "@/components/VideoGridItems";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SignInPopover from "@/components/SignInPopover";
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
import { pluralize } from "@/utils/pluralize";

interface PollOption {
  _id: string;
  text: string;
  votesCount: number;
  isVoted: boolean;
}

interface SharedVideo {
  _id: string;
  title: string;
  thumbnail: string;
  duration: number;
  views: number;
  createdAt: string;
}

interface CommunityPost {
  _id: string;
  type?: "text" | "poll" | "video";
  content: string;
  image?: string;
  videoDetails?: SharedVideo;
  pollOptions?: PollOption[];
  totalVotes?: number;
  hasVoted?: boolean;
  owner: string;
  ownerDetails?: {
    _id: string;
    userName: string;
    fullName: string;
    avatar: string;
  };
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
  editedAt?: string | null;
}

interface CommunityPostsProps {
  channelId: string;
  isOwner: boolean;
}

const CommunityPosts = ({ channelId, isOwner }: CommunityPostsProps) => {
  const { user, isLoggedIn } = useAppSelector((state) => state.auth);
  const {
    data: tweetsData,
    isLoading,
    refetch,
  } = useGetUserTweetsQuery(channelId, { skip: !channelId });

  const [createTweet, { isLoading: isCreating }] = useCreateTweetMutation();
  const [votePoll, { isLoading: isVoting }] = useVotePollMutation();
  const [updateTweet, { isLoading: isUpdating }] = useUpdateTweetMutation();
  const [deleteTweet, { isLoading: isDeleting }] = useDeleteTweetMutation();
  const [toggleTweetLike] = useToggleTweetLikeMutation();

  // Composer state
  const [postType, setPostType] = useState<"text" | "poll" | "video">("text");
  const [content, setContent] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: channelVideosData } = useGetPublishedVideosByChannelQuery(
    { userId: channelId, sortBy: "latest" },
    { skip: !isOwner || !isLoggedIn || !channelId }
  );
  const channelVideos: SharedVideo[] = channelVideosData?.data || [];

  // Edit / Delete state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [postToDelete, setPostToDelete] = useState<CommunityPost | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOptionChange = (index: number, value: string) => {
    setPollOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? value : opt))
    );
  };

  const handleAddOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions((prev) => [...prev, ""]);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (pollOptions.length > 2) {
      setPollOptions((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const validPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const canSubmit =
    content.trim().length > 0 &&
    (postType === "text" ||
      (postType === "poll" && validPollOptions.length >= 2) ||
      (postType === "video" && !!selectedVideoId));

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    try {
      await createTweet({
        type: postType,
        content: content.trim(),
        image: postType === "text" ? imageFile : null,
        pollOptions: postType === "poll" ? validPollOptions : undefined,
        videoId: postType === "video" ? selectedVideoId : undefined,
      }).unwrap();
      setContent("");
      setPollOptions(["", ""]);
      setSelectedVideoId("");
      clearImage();
      setPostType("text");
      toast.success(
        postType === "poll"
          ? "Poll published"
          : postType === "video"
          ? "Video post published"
          : "Post published"
      );
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to publish post");
    }
  };

  const handleVote = async (tweetId: string, optionId: string) => {
    try {
      await votePoll({ tweetId, optionId }).unwrap();
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to record vote");
    }
  };

  const handleSaveEdit = async (tweetId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;

    try {
      await updateTweet({ tweetId, content: trimmed }).unwrap();
      setEditingPostId(null);
      setEditingContent("");
      toast.success("Post updated");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to update post");
    }
  };

  const handleConfirmDelete = async () => {
    if (!postToDelete) return;
    try {
      await deleteTweet(postToDelete._id).unwrap();
      setPostToDelete(null);
      toast.success("Post deleted");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to delete post");
    }
  };

  const handleToggleLike = async (tweetId: string) => {
    try {
      await toggleTweetLike(tweetId).unwrap();
      refetch();
    } catch (_err) {
      toast.error("Failed to update like");
    }
  };

  const posts: CommunityPost[] = tweetsData?.data || [];

  return (
    <div className="max-w-2xl py-6 space-y-6">
      {/* Composer (channel owner only) */}
      {isOwner && isLoggedIn && (
        <form
          onSubmit={handleCreatePost}
          className="p-4 space-y-3 border shadow-sm rounded-2xl border-border bg-card"
        >
          <div className="flex items-start gap-3">
            <img
              src={user?.avatar}
              alt={user?.fullName}
              className="object-cover object-center rounded-full size-10 shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-3">
              {/* Post / Poll Mode Switch */}
              <div className="inline-flex p-1 rounded-full bg-muted">
                <button
                  type="button"
                  onClick={() => setPostType("text")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    postType === "text"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <MessageSquareText size={13} />
                  <span>Post</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPostType("poll");
                    clearImage();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    postType === "poll"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <BarChart3 size={13} />
                  <span>Poll</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPostType("video");
                    clearImage();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    postType === "video"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <VideoIcon size={13} />
                  <span>Video</span>
                </button>
              </div>

              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  postType === "poll"
                    ? "Ask your audience a question..."
                    : postType === "video"
                    ? "Say something about this video..."
                    : "Share an update or thought with your audience..."
                }
                rows={3}
                className="resize-none border-border bg-background focus-visible:ring-sky-500/30 focus-visible:border-sky-500"
              />

              {/* Video Picker (Video post only) */}
              {postType === "video" && (
                <div className="space-y-1.5">
                  {channelVideos.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Publish a video first to share it in your community tab.
                    </p>
                  ) : (
                    <select
                      value={selectedVideoId}
                      onChange={(e) => setSelectedVideoId(e.target.value)}
                      className="w-full h-10 px-3 text-sm border rounded-lg border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-[var(--brand,#0ea5e9)]/30"
                    >
                      <option value="">Select a video to share...</option>
                      {channelVideos.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Poll Options Composer */}
              {postType === "poll" && (
                <div className="space-y-2">
                  {pollOptions.map((option, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        value={option}
                        onChange={(e) =>
                          handleOptionChange(idx, e.target.value)
                        }
                        placeholder={`Option ${idx + 1}`}
                        className="h-9 text-sm rounded-lg"
                      />
                      {pollOptions.length > 2 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveOption(idx)}
                          aria-label="Remove option"
                          className="size-8 rounded-full text-muted-foreground hover:text-red-500 shrink-0"
                        >
                          <X size={15} />
                        </Button>
                      )}
                    </div>
                  ))}
                  {pollOptions.length < 5 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddOption}
                      className="gap-1.5 rounded-full text-xs"
                    >
                      <Plus size={14} />
                      <span>Add option</span>
                    </Button>
                  )}
                </div>
              )}

              {/* Image Preview (Text post only) */}
              {postType === "text" && imagePreview && (
                <div className="relative w-fit">
                  <img
                    src={imagePreview}
                    alt="Post preview"
                    className="object-cover border max-h-64 rounded-xl border-border"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove image"
                    className="absolute p-1 text-white rounded-full top-2 right-2 bg-black/70 hover:bg-black/90"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                {postType === "text" ? (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-1.5 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      <ImagePlus size={16} />
                      <span>Image</span>
                    </Button>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {postType === "poll"
                      ? "2–5 options"
                      : "Share a published video"}
                  </span>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={isCreating || !canSubmit}
                  className="px-5 text-white rounded-full bg-sky-500 hover:bg-sky-600"
                >
                  {isCreating ? (
                    <>
                      <Loader2 size={14} className="mr-1.5 animate-spin" />
                      Posting...
                    </>
                  ) : postType === "poll" ? (
                    "Post poll"
                  ) : (
                    "Post"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 size={24} className="mr-2 animate-spin" />
          <span>Loading posts...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && posts.length === 0 && (
        <div className="flex flex-col items-center justify-center py-14 text-center text-muted-foreground">
          <MessageSquareText size={44} strokeWidth={1.25} className="mb-3" />
          <p className="text-base font-medium text-foreground">
            No community posts yet
          </p>
          <p className="mt-1 text-sm">
            {isOwner
              ? "Write your first update or poll above to connect with your viewers."
              : "Check back later for updates from this channel."}
          </p>
        </div>
      )}

      {/* Post Feed */}
      <div className="space-y-4">
        {posts.map((post) => {
          const isEditing = editingPostId === post._id;
          const isPoll =
            post.type === "poll" &&
            Array.isArray(post.pollOptions) &&
            post.pollOptions.length > 0;
          const totalVotes = post.totalVotes || 0;
          const showResults = !!post.hasVoted || isOwner;
          // Use the explicit editedAt flag: updatedAt also changes on poll votes.
          const wasEdited = Boolean(post.editedAt);

          return (
            <article
              key={post._id}
              className="p-4 border rounded-2xl border-border bg-card sm:p-5"
            >
              <div className="flex items-start gap-3">
                <img
                  src={post.ownerDetails?.avatar}
                  alt={post.ownerDetails?.fullName}
                  className="object-cover object-center rounded-full size-10 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">
                        {post.ownerDetails?.fullName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(new Date(post.createdAt))}
                        {wasEdited ? " (edited)" : ""}
                      </span>
                    </div>

                    {isOwner && isLoggedIn && !isEditing && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Post options"
                            className="rounded-full size-8"
                          >
                            <EllipsisVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingPostId(post._id);
                              setEditingContent(post.content);
                            }}
                            className="gap-2 cursor-pointer"
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setPostToDelete(post)}
                            className="gap-2 text-red-500 cursor-pointer focus:text-red-500"
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-2 space-y-2">
                      <Textarea
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        rows={3}
                        autoFocus
                        className="resize-none border-sky-500 focus-visible:ring-sky-500/30"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingPostId(null);
                            setEditingContent("");
                          }}
                          disabled={isUpdating}
                          className="rounded-full"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSaveEdit(post._id)}
                          disabled={
                            isUpdating ||
                            !editingContent.trim() ||
                            editingContent.trim() === post.content
                          }
                          className="text-white rounded-full bg-sky-500 hover:bg-sky-600"
                        >
                          {isUpdating ? (
                            <Loader2
                              size={14}
                              className="mr-1.5 animate-spin"
                            />
                          ) : null}
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {post.content}
                    </p>
                  )}

                  {/* Poll Options */}
                  {isPoll && (
                    <div className="mt-3 space-y-2">
                      {post.pollOptions!.map((option) => {
                        const percentage =
                          totalVotes > 0
                            ? Math.round((option.votesCount / totalVotes) * 100)
                            : 0;

                        const buttonContent = (
                          <button
                            type="button"
                            disabled={isLoggedIn && isVoting}
                            onClick={
                              isLoggedIn
                                ? () => handleVote(post._id, option._id)
                                : undefined
                            }
                            className={`relative flex items-center justify-between w-full px-3.5 py-2.5 overflow-hidden text-sm text-left border rounded-xl transition-colors ${
                              option.isVoted
                                ? "border-sky-500 font-medium"
                                : "border-border hover:border-sky-500/60"
                            }`}
                          >
                            {showResults && (
                              <span
                                aria-hidden="true"
                                style={{ width: `${percentage}%` }}
                                className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                                  option.isVoted
                                    ? "bg-sky-500/25"
                                    : "bg-muted/70"
                                }`}
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-2 min-w-0">
                              {option.isVoted && (
                                <Check
                                  size={14}
                                  className="text-sky-500 shrink-0"
                                />
                              )}
                              <span className="truncate">{option.text}</span>
                            </span>
                            {showResults && (
                              <span className="relative z-10 ml-3 text-xs text-muted-foreground shrink-0">
                                {percentage}%
                              </span>
                            )}
                          </button>
                        );

                        return isLoggedIn ? (
                          <div key={option._id}>{buttonContent}</div>
                        ) : (
                          <SignInPopover
                            key={option._id}
                            title="Want to vote in this poll?"
                            description="Sign in to make your opinion count."
                          >
                            {buttonContent}
                          </SignInPopover>
                        );
                      })}
                      <p className="pt-0.5 text-xs text-muted-foreground">
                        {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
                      </p>
                    </div>
                  )}

                  {post.image && (
                    <img
                      src={post.image}
                      alt="Community post attachment"
                      className="object-cover w-full mt-3 border max-h-96 rounded-xl border-border"
                      loading="lazy"
                    />
                  )}

                  {/* Embedded Shared Video Card */}
                  {post.type === "video" && post.videoDetails && (
                    <a
                      href={`/watch?v=${post.videoDetails._id}`}
                      className="flex flex-col gap-3 p-3 mt-3 transition-colors border rounded-xl border-border bg-muted/40 sm:flex-row hover:bg-muted/70"
                    >
                      <div className="relative w-full sm:w-44 aspect-video shrink-0 overflow-hidden rounded-lg bg-muted">
                        <img
                          src={post.videoDetails.thumbnail}
                          alt={post.videoDetails.title}
                          className="object-cover w-full h-full"
                          loading="lazy"
                        />
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[11px] font-medium text-white rounded bg-black/80">
                          {formatDuration(post.videoDetails.duration)}
                        </span>
                      </div>
                      <div className="flex flex-col justify-center min-w-0">
                        <p className="text-sm font-semibold line-clamp-2">
                          {post.videoDetails.title}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {VIEW_FORMATTER.format(post.videoDetails.views)} {pluralize(post.videoDetails.views, "view")}
                          •{" "}
                          {formatTimeAgo(new Date(post.videoDetails.createdAt))}
                        </p>
                      </div>
                    </a>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    {isLoggedIn ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleLike(post._id)}
                        className={`gap-1.5 rounded-full h-8 px-3 ${
                          post.isLiked
                            ? "text-sky-500 hover:text-sky-400"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <ThumbsUp
                          size={15}
                          className={post.isLiked ? "fill-sky-500" : ""}
                        />
                        <span className="text-xs">{post.likesCount}</span>
                      </Button>
                    ) : (
                      <SignInPopover
                        title="Like this post?"
                        description="Sign in to make your opinion count."
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 gap-1.5 px-3 rounded-full text-muted-foreground hover:text-foreground"
                        >
                          <ThumbsUp size={15} />
                          <span className="text-xs">{post.likesCount}</span>
                        </Button>
                      </SignInPopover>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!postToDelete}
        onOpenChange={(open) => {
          if (!open) setPostToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete post</DialogTitle>
            <DialogDescription>
              Delete this community post permanently?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => setPostToDelete(null)}
              disabled={isDeleting}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="text-white bg-red-600 rounded-full hover:bg-red-700"
            >
              {isDeleting ? (
                <Loader2 size={14} className="mr-1.5 animate-spin" />
              ) : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommunityPosts;
