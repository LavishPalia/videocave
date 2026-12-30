import React, { useState } from "react";
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  useGetVideoCommentsQuery,
  useUpdateCommentMutation,
} from "@/slices/commentsApiSlice";
import { useToggleCommentLikeMutation } from "@/slices/likesApiSlice";
import { useGetCurrentUserQuery } from "@/slices/usersApiSlice";
import Button from "@/components/Button";
import { formatTimeAgo } from "@/utils/formatTimeAgo";
import {
  ChevronDown,
  ChevronUp,
  ThumbsDown,
  ThumbsUp,
  EllipsisVertical,
  CircleUserRound,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import { useAppSelector } from "@/app/hooks";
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

interface VideoComment {
  _id: string;
  owner: string;
  userDetails: {
    userName: string;
    avatar: string;
    fullName: string;
  }[];
  updatedAt: Date;
  createdAt?: Date;
  content: string;
  likesCount?: number;
  isLiked?: boolean;
  repliesCount?: number;
  replies?: VideoComment[];
}

const CommentsSection = ({ videoId }: { videoId: string }) => {
  const [enteredComment, setEnteredComment] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [commentToDelete, setCommentToDelete] = useState<VideoComment | null>(
    null
  );
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [expandedReplies, setExpandedReplies] = useState<
    Record<string, boolean>
  >({});
  const [likingCommentIds, setLikingCommentIds] = useState<Set<string>>(
    new Set()
  );

  const { data: comments, refetch: refetchComments } = useGetVideoCommentsQuery(
    videoId,
    { skip: !videoId }
  );

  const { isLoggedIn } = useAppSelector((state) => state.auth);
  const { data: loggedInUser } = useGetCurrentUserQuery(null, {
    skip: !isLoggedIn,
  });
  const [addComment, { isLoading: isAddingComment }] = useAddCommentMutation();
  const [updateComment, { isLoading: isUpdatingComment }] =
    useUpdateCommentMutation();
  const [deleteComment, { isLoading: isDeletingComment }] =
    useDeleteCommentMutation();
  const [toggleCommentLike] = useToggleCommentLikeMutation();

  const handleCommentInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEnteredComment(e.target.value);
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleAddComment = async () => {
    try {
      if (enteredComment.trim()) {
        await addComment({ videoId, comment: enteredComment.trim() }).unwrap();
        setEnteredComment("");
        setIsFocused(false);
        toast.success("Comment added");
        refetchComments();
      }
    } catch (_error) {
      toast.error("Failed to add comment");
    }
  };

  const handleAddReply = async (parentCommentId: string) => {
    const trimmed = replyContent.trim();
    if (!trimmed) return;
    try {
      await addComment({
        videoId,
        comment: trimmed,
        parentComment: parentCommentId,
      }).unwrap();
      setReplyContent("");
      setReplyingToId(null);
      setExpandedReplies((prev) => ({ ...prev, [parentCommentId]: true }));
      toast.success("Reply added");
      refetchComments();
    } catch (_error) {
      toast.error("Failed to add reply");
    }
  };

  const handleCancel = () => {
    setEnteredComment("");
    setIsFocused(false);
  };

  const startEditing = (comment: VideoComment) => {
    setEditingCommentId(comment._id);
    setEditingContent(comment.content);
  };

  const cancelEditing = () => {
    setEditingCommentId(null);
    setEditingContent("");
  };

  const handleSaveEdit = async (commentId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;
    try {
      await updateComment({ commentId, updatedComment: trimmed }).unwrap();
      toast.success("Comment updated");
      setEditingCommentId(null);
      setEditingContent("");
      refetchComments();
    } catch (_error) {
      toast.error("Failed to update comment");
    }
  };

  const handleConfirmDelete = async () => {
    if (!commentToDelete) return;
    try {
      await deleteComment(commentToDelete._id).unwrap();
      toast.success("Comment deleted");
      setCommentToDelete(null);
      refetchComments();
    } catch (_error) {
      toast.error("Failed to delete comment");
    }
  };

  const handleToggleLike = async (commentId: string) => {
    if (likingCommentIds.has(commentId)) return;
    setLikingCommentIds((prev) => new Set(prev).add(commentId));
    try {
      await toggleCommentLike(commentId).unwrap();
      await refetchComments();
    } catch (_error) {
      toast.error("Failed to update comment like");
    } finally {
      setLikingCommentIds((prev) => {
        const next = new Set(prev);
        next.delete(commentId);
        return next;
      });
    }
  };

  const renderCommentItem = (
    comment: VideoComment,
    isReply = false,
    parentId?: string
  ) => {
    const isOwner =
      isLoggedIn &&
      !!loggedInUser?.data?._id &&
      loggedInUser.data._id === comment.owner;
    const isEditing = editingCommentId === comment._id;
    const wasEdited =
      comment.createdAt &&
      new Date(comment.updatedAt).getTime() -
        new Date(comment.createdAt).getTime() >
        1000;
    const replyTargetId = isReply && parentId ? parentId : comment._id;

    return (
      <div
        className={`flex w-full gap-3 group/comment ${isReply ? "mt-3" : "mt-5"}`}
        key={comment._id}
      >
        <img
          src={comment?.userDetails?.[0]?.avatar}
          alt={comment?.userDetails?.[0]?.fullName}
          className={`object-cover object-center rounded-full shrink-0 ${
            isReply ? "size-8" : "size-10"
          }`}
          loading="lazy"
        />
        <div className="flex flex-col min-w-0 grow">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">
              @{comment?.userDetails?.[0]?.userName}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatTimeAgo(new Date(comment?.createdAt ?? comment?.updatedAt))}
              {wasEdited ? " (edited)" : ""}
            </p>

            {isOwner && !isEditing && (
              <div className="ml-auto transition-opacity opacity-0 group-hover/comment:opacity-100 group-focus-within/comment:opacity-100">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Comment options"
                      className="size-8"
                    >
                      <EllipsisVertical size={18} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem
                      onClick={() => startEditing(comment)}
                      className="gap-2 cursor-pointer"
                    >
                      <Pencil size={15} />
                      <span>Edit</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setCommentToDelete(comment)}
                      className="gap-2 text-red-500 cursor-pointer focus:text-red-500"
                    >
                      <Trash2 size={15} />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="mt-2 space-y-2">
              <input
                type="text"
                value={editingContent}
                onChange={(e) => setEditingContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") cancelEditing();
                  if (e.key === "Enter" && editingContent.trim()) {
                    handleSaveEdit(comment._id);
                  }
                }}
                autoFocus
                className="w-full pb-1 text-sm bg-transparent border-b-2 border-[var(--brand,#0ea5e9)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button
                  onClick={cancelEditing}
                  variant="ghost"
                  className="px-3 py-1.5 text-xs rounded-full"
                  disabled={isUpdatingComment}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleSaveEdit(comment._id)}
                  className={`px-3 py-1.5 text-xs rounded-full ${
                    editingContent.trim() === "" ||
                    editingContent.trim() === comment.content
                      ? "opacity-50"
                      : "bg-[var(--brand,#0ea5e9)] text-white hover:bg-[var(--brand-hover,#0284c7)]"
                  }`}
                  disabled={
                    isUpdatingComment ||
                    editingContent.trim() === "" ||
                    editingContent.trim() === comment.content
                  }
                >
                  {isUpdatingComment ? (
                    <span className="inline-flex items-center gap-1">
                      <Loader2 size={12} className="animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <p className="w-[95%] text-sm mt-0.5 break-words">
              {comment?.content}
            </p>
          )}

          {/* Action Row: Like / Dislike / Reply */}
          <div className="flex items-center gap-1 mt-1">
            {isLoggedIn ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => handleToggleLike(comment._id)}
                  disabled={likingCommentIds.has(comment._id)}
                  aria-label={`Like comment (${comment.likesCount || 0})`}
                  aria-pressed={!!comment.isLiked}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-xs rounded-full ${
                    comment.isLiked
                      ? "text-[var(--brand,#0ea5e9)]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ThumbsUp
                    size={14}
                    className={
                      comment.isLiked ? "fill-[var(--brand,#0ea5e9)]" : ""
                    }
                  />
                  <span>{comment.likesCount || 0}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-foreground"
                >
                  <ThumbsDown size={14} />
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setReplyingToId(replyTargetId);
                    setReplyContent(
                      isReply ? `@${comment.userDetails?.[0]?.userName ?? ""} ` : ""
                    );
                  }}
                  className="px-2.5 py-1 text-xs font-medium rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  Reply
                </button>
              </>
            ) : (
              <>
                <SignInPopover
                  title="Want to join the conversation?"
                  description="Sign in to continue"
                >
                  <Button
                    variant="ghost"
                    aria-label={`Like comment (${comment.likesCount || 0})`}
                    className="inline-flex items-center h-8 gap-1.5 px-2.5 text-xs rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <ThumbsUp size={14} />
                    <span>{comment.likesCount || 0}</span>
                  </Button>
                </SignInPopover>
                <SignInPopover
                  title="Want to join the conversation?"
                  description="Sign in to continue"
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-foreground"
                  >
                    <ThumbsDown size={14} />
                  </Button>
                </SignInPopover>
                <SignInPopover
                  title="Want to join the conversation?"
                  description="Sign in to continue"
                >
                  <button
                    type="button"
                    className="px-2.5 py-1 text-xs font-medium rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    Reply
                  </button>
                </SignInPopover>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pt-4">
      <p className="text-xl font-semibold">
        {comments?.data?.totaldocs ?? comments?.data?.count ?? 0}{" "}
        {pluralize(comments?.data?.totaldocs ?? comments?.data?.count ?? 0, "Comment")}
      </p>
      <div className="flex gap-4 pt-6">
        {isLoggedIn && loggedInUser?.data?.avatar ? (
          <img
            src={loggedInUser.data.avatar}
            alt={loggedInUser.data.fullName}
            className="object-cover object-center rounded-full size-10 shrink-0"
            loading="lazy"
          />
        ) : (
          <div className="flex items-center justify-center rounded-full size-10 bg-muted text-muted-foreground shrink-0">
            <CircleUserRound size={24} />
          </div>
        )}
        {isLoggedIn ? (
          <input
            type="text"
            className="w-full h-8 pb-1 text-sm bg-transparent border-b-2 border-border focus:border-foreground focus:outline-none"
            placeholder="Add a comment..."
            value={enteredComment}
            onChange={handleCommentInput}
            onFocus={handleFocus}
            onKeyDown={(e) => {
              if (e.key === "Enter" && enteredComment.trim() && !isAddingComment) {
                e.preventDefault();
                handleAddComment();
              } else if (e.key === "Escape") {
                handleCancel();
              }
            }}
          />
        ) : (
          <SignInPopover
            title="Want to join the conversation?"
            description="Sign in to continue"
          >
            <button
              type="button"
              className="w-full h-8 pb-1 text-sm text-left bg-transparent border-b-2 border-border text-muted-foreground cursor-pointer"
            >
              Add a comment...
            </button>
          </SignInPopover>
        )}
      </div>

      {isFocused && (
        <div className="flex justify-end gap-2 mt-2">
          <Button
            onClick={handleCancel}
            variant="ghost"
            className="px-4 text-sm rounded-3xl dark:hover:bg-neutral-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddComment}
            variant={enteredComment.trim() === "" ? "disabled" : "ghost"}
            className={`px-4 rounded-3xl text-sm ${
              enteredComment.trim() === ""
                ? "text-gray-500"
                : "bg-[var(--brand,#0ea5e9)] text-white hover:bg-[var(--brand-hover,#0284c7)]"
            }`}
            disabled={enteredComment.trim() === "" || isAddingComment}
          >
            {isAddingComment ? "Posting..." : "Comment"}
          </Button>
        </div>
      )}

      {comments?.data?.videoComments?.map((comment: VideoComment) => {
        const replies = comment.replies || [];
        const isExpanded = !!expandedReplies[comment._id];

        return (
          <div key={comment._id}>
            {renderCommentItem(comment, false)}

            {/* Inline Reply Composer */}
            {replyingToId === comment._id && (
              <div className="flex gap-3 pl-13 ml-12 mt-3">
                {loggedInUser?.data?.avatar && (
                  <img
                    src={loggedInUser.data.avatar}
                    alt={loggedInUser.data.fullName}
                    className="object-cover rounded-full size-7 shrink-0"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Add a reply..."
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setReplyingToId(null);
                        setReplyContent("");
                      } else if (
                        e.key === "Enter" &&
                        replyContent.trim() &&
                        !isAddingComment
                      ) {
                        e.preventDefault();
                        handleAddReply(comment._id);
                      }
                    }}
                    className="w-full pb-1 text-sm bg-transparent border-b-2 border-[var(--brand,#0ea5e9)] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      className="px-3 py-1 text-xs rounded-full"
                      onClick={() => {
                        setReplyingToId(null);
                        setReplyContent("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => handleAddReply(comment._id)}
                      disabled={!replyContent.trim() || isAddingComment}
                      className="px-3 py-1 text-xs text-white rounded-full bg-[var(--brand,#0ea5e9)] hover:bg-[var(--brand-hover,#0284c7)]"
                    >
                      Reply
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Expandable Replies Toggle & Thread */}
            {replies.length > 0 && (
              <div className="ml-12 mt-1">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedReplies((prev) => ({
                      ...prev,
                      [comment._id]: !prev[comment._id],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full text-[var(--brand,#0ea5e9)] hover:bg-[var(--brand-soft,rgba(14,165,233,0.12))] transition-colors"
                >
                  {isExpanded ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                  <span>
                    {replies.length}{" "}
                    {replies.length === 1 ? "reply" : "replies"}
                  </span>
                </button>

                {isExpanded && (
                  <div className="relative pl-6">
                    {replies.map((reply, idx) => {
                      const isLast = idx === replies.length - 1;
                      return (
                        <div key={reply._id} className="relative flow-root">
                          {/* Vertical trunk line */}
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="absolute -left-5 top-0 bottom-0 w-px bg-border"
                            />
                          )}
                          {/* Curved L-connector pointing to reply avatar */}
                          <span
                            aria-hidden="true"
                            className="absolute -left-5 top-0 w-5 h-7 border-l border-b border-border rounded-bl-xl pointer-events-none"
                          />
                          {renderCommentItem(reply, true, comment._id)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!commentToDelete}
        onOpenChange={(open) => {
          if (!open) setCommentToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete comment</DialogTitle>
            <DialogDescription>
              Delete your comment permanently? Any replies under it will also be
              removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => setCommentToDelete(null)}
              disabled={isDeletingComment}
              className="px-4 py-2 text-sm rounded-full"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={isDeletingComment}
              className="px-4 py-2 text-sm text-white bg-red-600 rounded-full hover:bg-red-700"
            >
              {isDeletingComment ? (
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

export default CommentsSection;
