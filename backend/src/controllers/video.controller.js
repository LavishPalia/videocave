import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "../utils/upload.cloudinary.js";
import { Video } from "../models/Video.model.js";
import { User } from "../models/User.model.js";
import mongoose, { isValidObjectId } from "mongoose";
import { Playlist } from "../models/Playlist.model.js";
import { Like } from "../models/Like.model.js";
import { Comment } from "../models/Comment.model.js";
import { authorizedOwner } from "./playlist.controller.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { invalidateCachePrefix } from "../utils/cache.js";

const addVideoToPlaylistUtility = async (videoId, playlistId, req) => {
  if (!videoId || !playlistId) {
    throw new ApiError(400, "video id or playlist id is not provided");
  }

  if (!isValidObjectId(videoId) || !isValidObjectId(playlistId)) {
    throw new ApiError(400, "Invalid video id or playlist id");
  }

  // find playlist and if found add the video id in the videos array
  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist does not exist in DB");
  }

  if (!authorizedOwner(playlist.owner, req)) {
    throw new ApiError(403, "unauthorized access");
  }

  if (playlist.videos.some((id) => id.toString() === videoId.toString())) {
    return { success: true, playlist };
  }

  const updatedPlaylist = await Playlist.findByIdAndUpdate(
    playlistId,
    {
      $addToSet: { videos: videoId },
    },
    { new: true }
  );

  if (!updatedPlaylist) {
    throw new ApiError(500, "Failed to update playlist");
  }

  return { success: true, playlist: updatedPlaylist };
};

const publishVideo = asyncHandler(async (req, res, next) => {
  const { title, description, visibility, category, tags } = req.body;

  let playlistIds = [];
  if (req.body.playlistIds) {
    try {
      playlistIds = JSON.parse(req.body.playlistIds);
    } catch (_err) {
      return next(new ApiError(400, "Invalid playlistIds format"));
    }
  }

  if (!title) {
    return next(new ApiError(400, "title cannot be empty"));
  }

  if (!req.files || !req.files.videoFile || !req.files.thumbnail) {
    return next(
      new ApiError(400, "Please select a video and a thumbnail image to upload")
    );
  }

  const videoLocalPath = req?.files?.videoFile[0]?.path;
  const thumbnailLocalPath = req?.files?.thumbnail[0]?.path;

  const [video, thumbnail] = await Promise.all([
    uploadOnCloudinary(videoLocalPath),
    uploadOnCloudinary(thumbnailLocalPath),
  ]);
  if (!video) {
    return next(
      new ApiError(500, "something went wrong while uploading video")
    );
  }
  if (!thumbnail) {
    return next(
      new ApiError(500, "something went wrong while uploading thumbnail")
    );
  }

  const isPublished = visibility === "public" ? true : false;
  const isVerticalShort =
    typeof video.width === "number" &&
    typeof video.height === "number" &&
    video.height > video.width &&
    (video.duration ?? 0) <= 60;
  const isShort = req.body.isShort === "true" || isVerticalShort;

  let parsedTags = [];
  if (tags !== undefined) {
    try {
      const candidate = typeof tags === "string" ? JSON.parse(tags) : tags;
      if (Array.isArray(candidate)) {
        parsedTags = candidate
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 20);
      }
    } catch {
      parsedTags = String(tags)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20);
    }
  }

  // create a Video document and save in DB
  const videoDoc = await Video.create({
    title,
    description,
    category: category ? String(category).trim() || "General" : "General",
    tags: parsedTags,
    videoFile: video.url,
    thumbnail: thumbnail.url,
    duration: video.duration,
    owner: req.user._id,
    isPublished,
    isShort,
  });

  if (!videoDoc) {
    return next(
      new ApiError(500, "something went wrong while saving video in database")
    );
  }

  // Handle adding the video to playlists
  if (Array.isArray(playlistIds) && playlistIds.length > 0) {
    for (const playlistId of playlistIds) {
      console.log(`Adding video to playlist ${playlistId}`);

      await addVideoToPlaylistUtility(videoDoc._id, playlistId, req);
    }
  }

  await invalidateCachePrefix("videos");

  res
    .status(201)
    .json(new ApiResponse(200, videoDoc, "Video published successfully"));
});

const getVideoById = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  const existingVideo = await Video.findById(videoId).select("owner isPublished");

  // Unpublished videos are only visible to their owner. Respond with 404 so
  // we don't reveal that a draft with this id exists.
  const isOwner =
    req.user && existingVideo?.owner?.toString() === req.user._id.toString();

  if (!existingVideo || (!existingVideo.isPublished && !isOwner)) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  // Re-check visibility in every query below, so a video unpublished while
  // this request is in flight is neither counted nor returned.
  const visibleVideoMatch = {
    _id: new mongoose.Types.ObjectId(videoId),
    ...(isOwner ? {} : { isPublished: true }),
  };

  const viewUpdate = await Video.updateOne(visibleVideoMatch, {
    $inc: { views: 1 },
  });

  if (viewUpdate.matchedCount === 0) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  // pipeline
  const pipeline = [
    {
      $match: visibleVideoMatch,
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [
          {
            $project: {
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
        foreignField: "video",
        pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
        as: "likes",
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "owner._id",
        foreignField: "channel",
        pipeline: [{ $project: { _id: 0, subscriber: 1 } }],
        as: "subscribers",
      },
    },
    {
      $addFields: {
        owner: {
          $first: "$owner",
        },
        likes: {
          $size: "$likes",
        },
        subscribers: {
          $size: "$subscribers",
        },
        isLiked: req.user
          ? {
              $cond: {
                if: {
                  $in: [req.user._id, "$likes.likedBy"],
                },
                then: true,
                else: false,
              },
            }
          : false,
        isSubscribed: req.user
          ? {
              $cond: {
                if: {
                  $in: [req.user._id, "$subscribers.subscriber"],
                },
                then: true,
                else: false,
              },
            }
          : false,
      },
    },
  ];

  const video = await Video.aggregate(pipeline);

  if (!video.length) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  if (req.user) {
    // check if the videoId already exists in the watchHistory of the user
    const currentWatchHistory = req.user.watchHistory;

    const index = currentWatchHistory?.findIndex(
      (history) => history.toString() === videoId
    );
    if (index > -1) {
      currentWatchHistory?.splice(index, 1);
    }

    currentWatchHistory?.unshift(videoId);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          watchHistory: currentWatchHistory,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return next(
        new ApiError(
          500,
          "something went wrong while updating users watch history"
        )
      );
    }
  }

  // console.log("watch history updated user: \n", updatedUser.watchHistory);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        video[0],
        `video with id ${videoId} fetched successfully`
      )
    );
});

const getPublishedVideosByChannel = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const { sortBy } = req.query;

  if (!userId) {
    return next(new ApiError(400, "user id is missing"));
  }

  if (!isValidObjectId(userId)) {
    return next(new ApiError(400, "Invalid User ID"));
  }

  const pipeline = [
    {
      $match: {
        owner: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $match: {
        isPublished: true,
      },
    },
  ];

  // Dynamically add the $sort stage based on sortBy
  if (sortBy === "latest") {
    pipeline.push({
      $sort: { createdAt: -1 }, // Sort by newest first
    });
  } else if (sortBy === "oldest") {
    pipeline.push({
      $sort: { createdAt: 1 }, // Sort by oldest first
    });
  } else if (sortBy === "popular") {
    pipeline.push({
      $sort: { views: -1 }, // Sort by highest views
    });
  } else {
    throw new Error(`Invalid sortBy value: ${sortBy}`);
  }

  // Add the $project stage
  pipeline.push({
    $project: {
      thumbnail: 1,
      title: 1,
      duration: 1,
      views: 1,
      createdAt: 1,
      updatedAt: 1,
    },
  });

  const videos = await Video.aggregate(pipeline);

  console.log("videos", videos);

  if (!videos) {
    return next(new ApiError("user does not exist in the DB"));
  }

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        videos,
        "all the published videos of the channel fetched successfully"
      )
    );
});

const getVideosDataByChannel = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (!userId) {
    return next(new ApiError(400, "user id is missing"));
  }

  if (!isValidObjectId(userId)) {
    return next(new ApiError(400, "Invalid User ID"));
  }

  if (!authorizedOwner(userId, req)) {
    return next(new ApiError(403, "Forbidden"));
  }

  const pipeline = [
    {
      $match: {
        owner: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $sort: {
        isPublished: 1,
        createdAt: -1,
      },
    },
    {
      $lookup: {
        from: "comments",
        localField: "_id",
        foreignField: "video",
        as: "comments",
      },
    },
    {
      $lookup: {
        from: "likes",
        localField: "_id",
        foreignField: "video",
        as: "likes",
      },
    },
    {
      $lookup: {
        from: "playlists",
        let: { videoId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $in: ["$$videoId", "$videos"] },
                  { $eq: ["$owner", new mongoose.Types.ObjectId(userId)] },
                ],
              },
            },
          },
          {
            $project: { _id: 1 },
          },
        ],
        as: "playlistIds",
      },
    },
    {
      $addFields: {
        likes: {
          $size: "$likes",
        },
        comments: {
          $size: "$comments",
        },
        playlists: {
          $map: {
            input: "$playlistIds",
            as: "pl",
            in: "$$pl._id",
          },
        },
      },
    },

    {
      $project: {
        thumbnail: 1,
        videoFile: 1,
        description: 1,
        title: 1,
        duration: 1,
        playlists: 1,
        views: 1,
        isPublished: 1,
        likes: 1,
        comments: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
  ];

  const videos = await Video.aggregate(pipeline);

  // console.log("videos", videos);

  if (!videos) {
    return next(new ApiError(404, "user does not exist in the DB"));
  }

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        videos,
        "all the videos of the channel fetched successfully"
      )
    );
});

const updateVideo = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  const existingVideo = await Video.findById(videoId);
  if (!existingVideo) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  if (!authorizedOwner(existingVideo.owner, req)) {
    return next(new ApiError(403, "Forbidden"));
  }

  const { title, description, visibility, category, tags, isShort } = req.body;

  let playlistIds = [];
  try {
    playlistIds = JSON.parse(req.body.playlistIds || "[]");
  } catch (_err) {
    return next(new ApiError(400, "Invalid playlistIds format"));
  }

  // get local path of thumbnail
  let newThumbnail;
  const oldThumbnailUrl = existingVideo.thumbnail;

  if (req.file) {
    const thumbnailLocalPath = req.file?.path;
    newThumbnail = await uploadOnCloudinary(thumbnailLocalPath);

    if (!newThumbnail) {
      return next(
        new ApiError(500, "something went wrong while uploading thumbnail")
      );
    }
  }

  if (Array.isArray(playlistIds) && playlistIds.length > 0) {
    for (const playlistId of playlistIds) {
      await addVideoToPlaylistUtility(videoId, playlistId, req);
    }
  }

  const updateFields = {};
  if (title !== undefined) updateFields.title = title;
  if (description !== undefined) updateFields.description = description;
  if (category !== undefined) {
    updateFields.category = String(category).trim() || "General";
  }
  if (tags !== undefined) {
    try {
      const parsedTags = typeof tags === "string" ? JSON.parse(tags) : tags;
      if (Array.isArray(parsedTags)) {
        updateFields.tags = parsedTags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 20);
      }
    } catch {
      updateFields.tags = String(tags)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20);
    }
  }
  if (isShort !== undefined) {
    updateFields.isShort = isShort === true || isShort === "true";
  }
  if (newThumbnail?.url) updateFields.thumbnail = newThumbnail.url;
  if (visibility !== undefined) {
    updateFields.isPublished = visibility === "public";
  }

  const updatedVideo = await Video.findByIdAndUpdate(
    videoId,
    { $set: updateFields },
    { new: true }
  );

  if (!updatedVideo) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  if (newThumbnail?.url && oldThumbnailUrl?.includes("cloudinary")) {
    try {
      await deleteFromCloudinary(oldThumbnailUrl, "image");
    } catch (err) {
      console.error("Failed to delete old thumbnail from Cloudinary", err);
    }
  }

  await invalidateCachePrefix("videos");

  res
    .status(200)
    .json(
      new ApiResponse(200, updatedVideo, "Video details updated successfully")
    );
});

const deleteVideo = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  // if the video with provided id is deleted then return error
  let video = await Video.findById(videoId);

  if (!video) {
    return next(
      new ApiError(400, `video with id ${videoId} is already deleted`)
    );
  }

  // console.log(req.user._id.toString() === video.owner.toString());

  // check if the user has the authority to delete the video
  if (req.user._id.toString() !== video.owner.toString()) {
    return next(
      new ApiError(
        401,
        "You do not have permission to perform this action on this resource"
      )
    );
  }
  const deletedVideo = await Video.findByIdAndDelete(videoId);

  if (!deletedVideo) {
    return next(new ApiError(404, `video with id ${videoId} does not exist`));
  }

  // Cascade cleanup of dangling references in DB
  await Promise.all([
    Like.deleteMany({ video: videoId }),
    Comment.deleteMany({ video: videoId }),
    Playlist.updateMany({ videos: videoId }, { $pull: { videos: videoId } }),
    User.updateMany(
      { $or: [{ watchHistory: videoId }, { watchLater: videoId }] },
      { $pull: { watchHistory: videoId, watchLater: videoId } }
    ),
  ]);

  // Delete media assets from Cloudinary after DB delete commits
  const mediaDeletions = [];
  if (deletedVideo.videoFile?.includes("cloudinary")) {
    mediaDeletions.push(deleteFromCloudinary(deletedVideo.videoFile, "video"));
  }
  if (deletedVideo.thumbnail?.includes("cloudinary")) {
    mediaDeletions.push(deleteFromCloudinary(deletedVideo.thumbnail, "image"));
  }
  if (mediaDeletions.length > 0) {
    await Promise.all(mediaDeletions);
  }

  // console.log("Deleted video data: \n", deletedVideo);

  await invalidateCachePrefix("videos");

  res.status(200).json(new ApiResponse(200, {}, "video deleted successfully"));
});

const searchVideosAndChannels = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  const query = typeof req.query.query === "string" ? req.query.query.trim() : "";

  if (!query) {
    return next(new ApiError(400, "search query is required"));
  }

  // Treat the user's input as literal text, not as a regular expression.
  const queryRegex = new RegExp(escapeRegex(query), "i");

  // Channel search pipeline
  const channelPipeline = [
    {
      $match: {
        $or: [{ userName: queryRegex }, { fullName: queryRegex }],
      },
    },
    {
      $lookup: {
        from: "videos",
        let: { ownerId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$owner", "$$ownerId"] },
                  { $eq: ["$isPublished", true] },
                ],
              },
            },
          },
          {
            $sort: {
              createdAt: -1,
            },
          },
        ],
        as: "videos",
      },
    },
    { $match: { "videos.0": { $exists: true } } }, // Ensure the channel has videos
    {
      $lookup: {
        from: "subscriptions",
        let: { channelId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$channel", "$$channelId"],
              },
            },
          },
        ],
        as: "subscriptions",
      },
    },
    {
      $addFields: {
        subscriberCount: { $size: "$subscriptions" }, // Count total subscribers
        isSubscribedByCurrentUser: req.user
          ? {
              $in: [
                req.user._id,
                {
                  $map: {
                    input: "$subscriptions",
                    as: "sub",
                    in: "$$sub.subscriber",
                  },
                },
              ],
            }
          : false, // Check if current user is subscribed
      },
    },
    {
      $project: {
        _id: 1,
        fullName: 1,
        avatar: 1,
        userName: 1,
        videoCount: { $size: "$videos" },
        latestVideos: { $slice: ["$videos", 10] },
        subscriberCount: 1,
        isSubscribedByCurrentUser: 1,
      },
    },
    { $limit: 1 },
  ];

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  // Video search pipeline
  const videoPipeline = [
    { $match: { $text: { $search: query }, isPublished: true } },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [{ $project: { userName: 1, fullName: 1, avatar: 1 } }],
      },
    },
    { $addFields: { owner: { $arrayElemAt: ["$owner", 0] } } },
    { $skip: (pageNum - 1) * limitNum },
    { $limit: limitNum },
  ];

  const [[matchingChannel], videos, totalVideos] = await Promise.all([
    User.aggregate(channelPipeline),
    Video.aggregate(videoPipeline),
    Video.countDocuments({
      $text: { $search: query },
      isPublished: true,
    }),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        channel: matchingChannel || null,
        videos,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalVideos / parseInt(limit)),
        totalVideos,
      },
      "Search results fetched successfully"
    )
  );
});

const ALLOWED_VIDEO_SORT_FIELDS = new Set([
  "createdAt",
  "views",
  "duration",
  "title",
]);

const getAllVideos = asyncHandler(async (req, res, next) => {
  const {
    sortBy = "createdAt",
    limit = 100,
    page = 1,
    sortType = -1,
    category,
  } = req.query;

  const safeSortBy = ALLOWED_VIDEO_SORT_FIELDS.has(sortBy)
    ? sortBy
    : "createdAt";
  const safeSortType = parseInt(sortType, 10) === 1 ? 1 : -1;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));

  const matchStage = { isPublished: true };
  if (category && category !== "All") {
    matchStage.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  const pipeline = [
    {
      $match: matchStage,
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
              fullName: 1,
              userName: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        owner: { $arrayElemAt: ["$ownerDetails", 0] },
      },
    },
    {
      $sort: {
        [safeSortBy]: safeSortType,
      },
    },
    {
      $skip: (pageNum - 1) * limitNum,
    },
    {
      $limit: limitNum,
    },
  ].filter(Boolean);

  const [videos, totalVideos] = await Promise.all([
    Video.aggregate(pipeline),
    Video.countDocuments(matchStage),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        videos,
        currentPage: pageNum,
        totalPages: Math.ceil(totalVideos / limitNum),
        totalVideos,
      },
      "Videos fetched successfully"
    )
  );

  // res.status(200).json(
  //   new ApiResponse(
  //     200,
  //     {
  //       count: response.docs.length,
  //       currentPage: response.page,
  //       nextPage: response.nextPage,
  //       prevPage: response.prevPage,
  //       totalPages: response.totalPages,
  //       hasNextPage: response.hasNextPage,
  //       hasPrevPage: response.hasPrevPage,
  //       totaldocs: response.totalDocs,
  //       pagingCounter: response.pagingCounter,
  //       searchedVideos: response.docs,
  //     },
  //     "All videos fetched successfully"
  //   )
  // );
});

const togglePublishStatus = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;

  if (!videoId) {
    return next(new ApiError(400, "video id is missing."));
  }

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "invalid video id"));
  }

  const video = await Video.findById(videoId);

  if (!video) {
    return next(
      new ApiError(404, `video with id ${videoId} doesn't exist in DB.`)
    );
  }

  if (!authorizedOwner(video.owner, req)) {
    return next(new ApiError(403, "Forbidden"));
  }

  video.isPublished = !video.isPublished;

  await video.save({ validateBeforeSave: false });

  await invalidateCachePrefix("videos");

  return res
    .status(200)
    .json(new ApiResponse(200, video, "Video publish status updated!"));
});

const getShorts = asyncHandler(async (req, res) => {
  const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limitNum = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const userObjectId = req.user?._id
    ? new mongoose.Types.ObjectId(req.user._id)
    : null;

  const matchStage = {
    isPublished: true,
    $or: [{ isShort: true }, { duration: { $gt: 0, $lte: 60 } }],
  };

  const [shorts, totalShorts] = await Promise.all([
    Video.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1 } },
      { $skip: (pageNum - 1) * limitNum },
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
          foreignField: "video",
          pipeline: [{ $project: { _id: 0, likedBy: 1 } }],
          as: "likes",
        },
      },
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "video",
          pipeline: [{ $project: { _id: 1 } }],
          as: "comments",
        },
      },
      {
        $addFields: {
          owner: { $arrayElemAt: ["$ownerDetails", 0] },
          likesCount: { $size: "$likes" },
          commentsCount: { $size: "$comments" },
          isLiked: userObjectId
            ? { $in: [userObjectId, "$likes.likedBy"] }
            : false,
        },
      },
      {
        $project: {
          ownerDetails: 0,
          likes: 0,
          comments: 0,
        },
      },
    ]),
    Video.countDocuments(matchStage),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        shorts,
        currentPage: pageNum,
        totalPages: Math.ceil(totalShorts / limitNum),
        totalShorts,
      },
      "Shorts fetched successfully"
    )
  );
});

const getSuggestedVideos = asyncHandler(async (req, res, next) => {
  const { videoId } = req.params;
  const limitNum = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 15));

  if (!isValidObjectId(videoId)) {
    return next(new ApiError(400, "Invalid video id"));
  }

  const currentVideo = await Video.findById(videoId)
    .select("owner category tags title")
    .lean();

  if (!currentVideo) {
    return next(new ApiError(404, "Video not found"));
  }

  const currentTags = Array.isArray(currentVideo.tags) ? currentVideo.tags : [];

  const pipeline = [
    {
      $match: {
        isPublished: true,
        _id: { $ne: new mongoose.Types.ObjectId(videoId) },
      },
    },
    {
      $addFields: {
        sameCategoryScore: {
          $cond: [
            {
              $and: [
                { $ne: [{ $ifNull: ["$category", ""] }, ""] },
                { $eq: ["$category", currentVideo.category || "General"] },
              ],
            },
            50,
            0,
          ],
        },
        sameOwnerScore: {
          $cond: [{ $eq: ["$owner", currentVideo.owner] }, 30, 0],
        },
        tagOverlapScore: currentTags.length
          ? {
              $multiply: [
                { $size: { $setIntersection: [{ $ifNull: ["$tags", []] }, currentTags] } },
                15,
              ],
            }
          : 0,
        popularityScore: {
          $min: [{ $divide: [{ $ifNull: ["$views", 0] }, 100] }, 20],
        },
      },
    },
    {
      $addFields: {
        relevanceScore: {
          $add: [
            "$sameCategoryScore",
            "$sameOwnerScore",
            "$tagOverlapScore",
            "$popularityScore",
          ],
        },
      },
    },
    { $sort: { relevanceScore: -1, createdAt: -1 } },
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
      $addFields: {
        owner: { $arrayElemAt: ["$ownerDetails", 0] },
      },
    },
    {
      $project: {
        ownerDetails: 0,
        sameCategoryScore: 0,
        sameOwnerScore: 0,
        tagOverlapScore: 0,
        popularityScore: 0,
      },
    },
  ];

  const videos = await Video.aggregate(pipeline);

  return res
    .status(200)
    .json(
      new ApiResponse(200, { videos }, "Suggested videos fetched successfully")
    );
});

export {
  publishVideo,
  getVideoById,
  updateVideo,
  deleteVideo,
  getAllVideos,
  getShorts,
  getSuggestedVideos,
  togglePublishStatus,
  getPublishedVideosByChannel,
  getVideosDataByChannel,
  searchVideosAndChannels,
};
