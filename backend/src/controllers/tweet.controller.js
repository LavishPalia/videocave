import mongoose, { isValidObjectId } from "mongoose";
import { Tweet } from "../models/Tweet.model.js";
import { Like } from "../models/Like.model.js";
import { Video } from "../models/Video.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  deleteFromCloudinary,
  uploadOnCloudinary,
} from "../utils/upload.cloudinary.js";
import { invalidateCachePrefix } from "../utils/cache.js";

const createTweet = asyncHandler(async (req, res, next) => {
  const { content, type = "text", videoId } = req.body;

  if (!content || !content.trim()) {
    return next(new ApiError(400, "Post content cannot be empty"));
  }

  if (!["text", "poll", "video"].includes(type)) {
    return next(new ApiError(400, "Invalid post type"));
  }

  let sharedVideoId = null;
  if (type === "video") {
    if (!videoId || !isValidObjectId(videoId)) {
      return next(new ApiError(400, "Please select a valid video to share"));
    }
    const existingVideo = await Video.findById(videoId);
    if (!existingVideo) {
      return next(new ApiError(404, "Selected video not found"));
    }
    if (existingVideo.owner.toString() !== req.user._id.toString()) {
      return next(
        new ApiError(403, "You can only share videos from your own channel")
      );
    }
    if (!existingVideo.isPublished) {
      return next(
        new ApiError(400, "Only published videos can be shared in posts")
      );
    }
    sharedVideoId = existingVideo._id;
  }

  let formattedOptions = [];
  if (type === "poll") {
    let rawOptions = req.body.pollOptions;
    if (typeof rawOptions === "string") {
      try {
        rawOptions = JSON.parse(rawOptions);
      } catch (_err) {
        return next(new ApiError(400, "Invalid poll options format"));
      }
    }

    if (!Array.isArray(rawOptions)) {
      return next(new ApiError(400, "Poll options must be a list"));
    }

    formattedOptions = rawOptions
      .map((opt) => (typeof opt === "string" ? opt.trim() : ""))
      .filter(Boolean)
      .map((text) => ({ text, votes: [] }));

    if (formattedOptions.length < 2 || formattedOptions.length > 5) {
      return next(
        new ApiError(400, "Polls must have between 2 and 5 non-empty options")
      );
    }
  }

  let imageUrl = "";
  const imageLocalPath = req.file?.path;
  if (type === "text" && imageLocalPath) {
    const uploadedImage = await uploadOnCloudinary(imageLocalPath);
    if (!uploadedImage || !uploadedImage.url) {
      return next(new ApiError(500, "Failed to upload post image"));
    }
    imageUrl = uploadedImage.url;
  }

  const tweet = await Tweet.create({
    type,
    content: content.trim(),
    image: imageUrl,
    pollOptions: formattedOptions,
    video: sharedVideoId,
    owner: req.user._id,
  });

  await invalidateCachePrefix("tweets");

  res
    .status(201)
    .json(new ApiResponse(201, tweet, "Community post created successfully"));
});

const getUserTweets = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!userId || !isValidObjectId(userId)) {
    return next(new ApiError(400, "Invalid user ID"));
  }

  const userObjectId = req.user
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const tweets = await Tweet.aggregate([
    {
      $match: {
        owner: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $sort: { createdAt: -1 },
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "ownerDetails",
        pipeline: [
          {
            $project: {
              _id: 1,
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
        foreignField: "tweet",
        pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
        as: "likes",
      },
    },
    {
      $lookup: {
        from: "videos",
        let: { sharedVideoId: "$video" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$_id", "$$sharedVideoId"] },
                  { $eq: ["$isPublished", true] },
                ],
              },
            },
          },
          {
            $project: {
              _id: 1,
              title: 1,
              thumbnail: 1,
              duration: 1,
              views: 1,
              createdAt: 1,
            },
          },
        ],
        as: "videoDetails",
      },
    },
    {
      $addFields: {
        type: { $ifNull: ["$type", "text"] },
        ownerDetails: { $first: "$ownerDetails" },
        videoDetails: { $first: "$videoDetails" },
        likesCount: { $size: "$likes" },
        isLiked: userObjectId ? { $in: [userObjectId, "$likes.likedBy"] } : false,
        pollOptions: {
          $map: {
            input: { $ifNull: ["$pollOptions", []] },
            as: "opt",
            in: {
              _id: "$$opt._id",
              text: "$$opt.text",
              votesCount: { $size: { $ifNull: ["$$opt.votes", []] } },
              isVoted: userObjectId
                ? { $in: [userObjectId, { $ifNull: ["$$opt.votes", []] }] }
                : false,
            },
          },
        },
      },
    },
    {
      $addFields: {
        totalVotes: { $sum: "$pollOptions.votesCount" },
        hasVoted: {
          $anyElementTrue: {
            $map: {
              input: "$pollOptions",
              as: "opt",
              in: "$$opt.isVoted",
            },
          },
        },
      },
    },
    {
      $project: {
        likes: 0,
      },
    },
  ]);

  res
    .status(200)
    .json(new ApiResponse(200, tweets, "Community posts fetched successfully"));
});

const votePoll = asyncHandler(async (req, res, next) => {
  const { tweetId } = req.params;
  const { optionId } = req.body;

  if (!tweetId || !isValidObjectId(tweetId)) {
    return next(new ApiError(400, "Invalid post ID"));
  }

  if (!optionId || !isValidObjectId(optionId)) {
    return next(new ApiError(400, "Invalid option ID"));
  }

  const tweet = await Tweet.findById(tweetId);
  if (!tweet || tweet.type !== "poll") {
    return next(new ApiError(404, "Poll not found"));
  }

  const targetOption = tweet.pollOptions.id(optionId);
  if (!targetOption) {
    return next(new ApiError(404, "Poll option not found"));
  }

  const userId = req.user._id;
  const userIdStr = userId.toString();
  const alreadyVotedTarget = targetOption.votes.some(
    (id) => id.toString() === userIdStr
  );

  // Atomically remove user's previous vote from all options
  await Tweet.updateOne(
    { _id: tweetId },
    { $pull: { "pollOptions.$[].votes": userId } }
  );

  // If clicking a different option, atomically cast the vote; clicking same option toggles off
  if (!alreadyVotedTarget) {
    await Tweet.updateOne(
      { _id: tweetId, "pollOptions._id": optionId },
      { $addToSet: { "pollOptions.$.votes": userId } }
    );
  }

  res.status(200).json(new ApiResponse(200, {}, "Vote recorded successfully"));
});

const updateTweet = asyncHandler(async (req, res, next) => {
  const { tweetId } = req.params;
  const { content } = req.body;

  if (!tweetId || !isValidObjectId(tweetId)) {
    return next(new ApiError(400, "Invalid post ID"));
  }

  if (!content || !content.trim()) {
    return next(new ApiError(400, "Post content cannot be empty"));
  }

  const tweet = await Tweet.findById(tweetId);
  if (!tweet) {
    return next(new ApiError(404, "Community post not found"));
  }

  if (tweet.owner.toString() !== req.user._id.toString()) {
    return next(
      new ApiError(403, "You are not authorized to update this post")
    );
  }

  const newContent = content.trim();
  if (newContent !== tweet.content) {
    tweet.content = newContent;
    tweet.editedAt = new Date();
  }
  await tweet.save();
  await invalidateCachePrefix("tweets");

  res
    .status(200)
    .json(new ApiResponse(200, tweet, "Community post updated successfully"));
});

const deleteTweet = asyncHandler(async (req, res, next) => {
  const { tweetId } = req.params;

  if (!tweetId || !isValidObjectId(tweetId)) {
    return next(new ApiError(400, "Invalid post ID"));
  }

  const tweet = await Tweet.findById(tweetId);
  if (!tweet) {
    return next(new ApiError(404, "Community post not found"));
  }

  if (tweet.owner.toString() !== req.user._id.toString()) {
    return next(
      new ApiError(403, "You are not authorized to delete this post")
    );
  }

  if (tweet.image?.includes("cloudinary")) {
    const publicId = tweet.image.split("/").pop()?.split(".")[0];
    if (publicId) {
      await deleteFromCloudinary(publicId);
    }
  }

  await Like.deleteMany({ tweet: tweet._id });
  await Tweet.findByIdAndDelete(tweetId);
  await invalidateCachePrefix("tweets");

  res
    .status(200)
    .json(new ApiResponse(200, {}, "Community post deleted successfully"));
});

const getFeedTweets = asyncHandler(async (req, res) => {
  const limitNum = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 6));

  const tweets = await Tweet.aggregate([
    { $sort: { createdAt: -1 } },
    { $limit: limitNum },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "ownerDetails",
        pipeline: [{ $project: { fullName: 1, userName: 1, avatar: 1 } }],
      },
    },
    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "tweet",
        pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
        as: "likes",
      },
    },
    {
      $addFields: {
        owner: { $arrayElemAt: ["$ownerDetails", 0] },
        likesCount: { $size: "$likes" },
      },
    },
    {
      $project: {
        ownerDetails: 0,
        likes: 0,
      },
    },
  ]);

  res
    .status(200)
    .json(
      new ApiResponse(200, { tweets }, "Community feed fetched successfully")
    );
});

export {
  createTweet,
  getUserTweets,
  getFeedTweets,
  votePoll,
  updateTweet,
  deleteTweet,
};
