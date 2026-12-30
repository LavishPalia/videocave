import mongoose, { isValidObjectId } from "mongoose";
import { Comment } from "../models/Comment.model.js";
import { Like } from "../models/Like.model.js";
import { Video } from "../models/Video.model.js";
import { createNotification } from "./notification.controller.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getVideoComments = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  const video = await Video.findById(videoId);
  if (!video) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  const userObjectId = req.user
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  const pipeline = [
    {
      $match: {
        video: new mongoose.Types.ObjectId(videoId),
        $or: [{ parentComment: null }, { parentComment: { $exists: false } }],
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "userDetails",
        pipeline: [
          {
            $project: {
              _id: 0,
              userName: 1,
              fullName: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "comment",
        pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
        as: "likes",
      },
    },
    {
      $lookup: {
        from: "comments",
        let: { parentId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$parentComment", "$$parentId"] },
            },
          },
          { $sort: { createdAt: 1 } },
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "userDetails",
              pipeline: [
                {
                  $project: {
                    _id: 0,
                    userName: 1,
                    fullName: 1,
                    avatar: 1,
                  },
                },
              ],
            },
          },
          {
            $lookup: {
              from: "likes",
              localField: "_id",
              foreignField: "comment",
              pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
              as: "likes",
            },
          },
          {
            $addFields: {
              likesCount: { $size: "$likes" },
              isLiked: userObjectId
                ? { $in: [userObjectId, "$likes.likedBy"] }
                : false,
            },
          },
          {
            $project: {
              likes: 0,
            },
          },
        ],
        as: "replies",
      },
    },
    {
      $addFields: {
        likesCount: { $size: "$likes" },
        isLiked: userObjectId
          ? { $in: [userObjectId, "$likes.likedBy"] }
          : false,
        repliesCount: { $size: "$replies" },
      },
    },
    {
      $project: {
        likes: 0,
      },
    },
  ];

  const comments = Comment.aggregate(pipeline);

  const options = {
    page: pageNum,
    limit: limitNum,
    pagination: true,
  };

  const response = await Comment.aggregatePaginate(comments, options);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        totaldocs: response.totalDocs,
        count: response.docs?.length,
        totalPages: response.totalPages,
        currentPage: response.page,
        nextPage: response.nextPage,
        prevPage: response.prevPage,
        hasNextPage: response.hasNextPage,
        hasPrevPage: response.hasPrevPage,
        pagingCounter: response.pagingCounter,
        videoComments: response.docs,
      },
      "video comments fetched successfully"
    )
  );
});

const addComment = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;
  const { comment, parentComment } = req.body;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  const video = await Video.findById(videoId);
  if (!video) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  if (typeof comment !== "string" || !comment.trim()) {
    return next(new ApiError(400, "comment cannot be empty"));
  }

  let validParentId = null;
  let parentDoc = null;
  if (parentComment) {
    if (!isValidObjectId(parentComment)) {
      return next(new ApiError(400, "invalid parent comment id"));
    }
    parentDoc = await Comment.findById(parentComment);
    if (!parentDoc || parentDoc.video.toString() !== video._id.toString()) {
      return next(new ApiError(404, "parent comment not found"));
    }
    // Keep threads one level deep (YouTube-style)
    validParentId = parentDoc.parentComment || parentDoc._id;
  }

  const addedComment = await Comment.create({
    content: comment.trim(),
    video: videoId,
    owner: req.user._id,
    parentComment: validParentId,
  });

  const actorName = req.user.fullName || req.user.userName;
  if (parentDoc) {
    await createNotification({
      recipient: parentDoc.owner,
      sender: req.user._id,
      type: "reply",
      message: `${actorName} replied to your comment on "${video.title}"`,
      video: video._id,
      comment: addedComment._id,
    });
  } else {
    await createNotification({
      recipient: video.owner,
      sender: req.user._id,
      type: "comment",
      message: `${actorName} commented on your video "${video.title}"`,
      video: video._id,
      comment: addedComment._id,
    });
  }

  res
    .status(201)
    .json(new ApiResponse(201, addedComment, "Comment added successfully"));
});

const updateComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;
  const { updatedComment } = req.body;

  if (!commentId) {
    return next(new ApiError(400, "comment id is missing."));
  }

  if (!isValidObjectId(commentId)) {
    return next(new ApiError(400, "invalid comment id"));
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    return next(
      new ApiError(404, `comment with id ${commentId} does not exist`)
    );
  }

  if (typeof updatedComment !== "string" || !updatedComment.trim()) {
    return next(new ApiError(400, "comment body is empty"));
  }

  if (comment.owner.toString() !== req.user._id.toString()) {
    return next(
      new ApiError(403, "you are not authorized to update this comment")
    );
  }

  const updatedCommentDoc = await Comment.findByIdAndUpdate(
    commentId,
    {
      $set: {
        content: updatedComment.trim(),
      },
    },
    { new: true }
  );

  if (!updatedCommentDoc) {
    return next(
      new ApiError(404, `comment with id ${commentId} does not exist`)
    );
  }

  res
    .status(200)
    .json(
      new ApiResponse(200, updatedCommentDoc, "comment updated successfully")
    );
});

const deleteComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  if (!commentId) {
    return next(new ApiError(400, "comment id is missing."));
  }

  if (!isValidObjectId(commentId)) {
    return next(new ApiError(400, "invalid comment id"));
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    return next(
      new ApiError(404, `comment with id ${commentId} does not exist`)
    );
  }

  if (comment.owner.toString() !== req.user._id.toString()) {
    return next(
      new ApiError(403, "you are not authorized to delete this comment")
    );
  }

  // Cascade delete replies and likes for both parent and child comments
  const childReplies = await Comment.find({ parentComment: commentId }).select(
    "_id"
  );
  const allCommentIds = [comment._id, ...childReplies.map((r) => r._id)];
  await Like.deleteMany({ comment: { $in: allCommentIds } });
  await Comment.deleteMany({ parentComment: commentId });
  await Comment.findByIdAndDelete(commentId);

  res
    .status(200)
    .json(new ApiResponse(200, {}, "comment deleted successfully"));
});

export { getVideoComments, addComment, updateComment, deleteComment };
