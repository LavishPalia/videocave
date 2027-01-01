import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/Video.model.js";
import { Playlist } from "../models/Playlist.model.js";
import { isValidObjectId } from "mongoose";
import { uploadMedia } from "../utils/storageProvider.js";
import { runModerationAndPiracyCheck } from "../utils/moderation.js";
import { invalidateCachePrefix } from "../utils/cache.js";

const CHUNK_ROOT_DIR = path.join(os.tmpdir(), "videocave-chunks");
fs.mkdirSync(CHUNK_ROOT_DIR, { recursive: true });

// In-memory session map (single-instance). Move to Redis in Phase 5 for
// multi-instance horizontal scaling.
const uploadSessions = new Map();

const safeRemoveDir = async (dirPath) => {
  try {
    await fs.promises.rm(dirPath, { recursive: true, force: true });
  } catch (err) {
    console.error("Failed to remove chunk dir:", dirPath, err?.message || err);
  }
};

export const initChunkedUpload = asyncHandler(async (req, res, next) => {
  const {
    fileName,
    fileSize,
    mimeType,
    totalChunks,
    title,
    description = "",
    visibility = "private",
    category = "General",
    tags = [],
    isShort = false,
    playlistIds = [],
  } = req.body;

  if (!fileName || !totalChunks || !title?.trim()) {
    return next(
      new ApiError(400, "fileName, totalChunks, and title are required")
    );
  }

  const parsedChunks = parseInt(totalChunks, 10);
  if (!Number.isFinite(parsedChunks) || parsedChunks < 1 || parsedChunks > 5000) {
    return next(new ApiError(400, "Invalid totalChunks value"));
  }

  const uploadId = crypto.randomUUID();
  const sessionDir = path.join(CHUNK_ROOT_DIR, uploadId);
  await fs.promises.mkdir(sessionDir, { recursive: true });

  uploadSessions.set(uploadId, {
    uploadId,
    ownerId: req.user._id.toString(),
    fileName: path.basename(String(fileName)),
    fileSize: Number(fileSize) || 0,
    mimeType: String(mimeType || "video/mp4"),
    totalChunks: parsedChunks,
    receivedChunks: new Set(),
    sessionDir,
    title: String(title).trim(),
    description: String(description),
    visibility: visibility === "public" ? "public" : "private",
    category: String(category || "General").trim(),
    tags: Array.isArray(tags)
      ? tags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    isShort: isShort === true || isShort === "true",
    playlistIds: Array.isArray(playlistIds)
      ? playlistIds.filter((pid) => isValidObjectId(pid))
      : [],
    createdAt: Date.now(),
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { uploadId, totalChunks: parsedChunks },
        "Chunked upload initialized"
      )
    );
});

export const uploadChunk = asyncHandler(async (req, res, next) => {
  const { uploadId, chunkIndex } = req.body;
  const session = uploadSessions.get(uploadId);

  if (!session) {
    return next(new ApiError(404, "Upload session not found or expired"));
  }

  if (session.ownerId !== req.user._id.toString()) {
    return next(new ApiError(403, "Unauthorized access to upload session"));
  }

  const idx = parseInt(chunkIndex, 10);
  if (!Number.isFinite(idx) || idx < 0 || idx >= session.totalChunks) {
    return next(new ApiError(400, "Invalid chunkIndex"));
  }

  if (!req.file?.path) {
    return next(new ApiError(400, "Chunk file is missing"));
  }

  const targetPath = path.join(session.sessionDir, `chunk-${idx}`);
  await fs.promises.copyFile(req.file.path, targetPath);
  session.receivedChunks.add(idx);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        uploadId,
        chunkIndex: idx,
        receivedCount: session.receivedChunks.size,
        totalChunks: session.totalChunks,
      },
      "Chunk uploaded"
    )
  );
});

export const completeChunkedUpload = asyncHandler(async (req, res, next) => {
  const { uploadId } = req.body;
  const session = uploadSessions.get(uploadId);

  if (!session) {
    return next(new ApiError(404, "Upload session not found or expired"));
  }

  if (session.ownerId !== req.user._id.toString()) {
    return next(new ApiError(403, "Unauthorized access to upload session"));
  }

  if (session.receivedChunks.size < session.totalChunks) {
    return next(
      new ApiError(
        400,
        `Upload incomplete: ${session.receivedChunks.size}/${session.totalChunks} chunks received`
      )
    );
  }

  const ext = path.extname(session.fileName) || ".mp4";
  const assembledPath = path.join(session.sessionDir, `assembled${ext}`);

  try {
    const writeStream = fs.createWriteStream(assembledPath);
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(session.sessionDir, `chunk-${i}`);
      const data = await fs.promises.readFile(chunkPath);
      await new Promise((resolve, reject) => {
        writeStream.write(data, (err) => (err ? reject(err) : resolve()));
      });
    }
    await new Promise((resolve, reject) => {
      writeStream.end((err) => (err ? reject(err) : resolve()));
    });

    const moderation = await runModerationAndPiracyCheck({
      filePath: assembledPath,
      title: session.title,
      description: session.description,
      ownerId: req.user._id,
    });

    const uploadedVideo = await uploadMedia(assembledPath);
    if (!uploadedVideo?.url) {
      return next(new ApiError(500, "Failed to upload assembled video"));
    }

    let thumbnailUrl = uploadedVideo.url.replace(/\.[^/.]+$/, ".jpg");
    if (req.file?.path) {
      const uploadedThumb = await uploadMedia(req.file.path);
      if (uploadedThumb?.url) thumbnailUrl = uploadedThumb.url;
    }

    const isPublished =
      session.visibility === "public" &&
      moderation.moderationStatus === "approved";

    const videoDoc = await Video.create({
      title: session.title,
      description: session.description,
      category: session.category,
      tags: session.tags,
      videoFile: uploadedVideo.url,
      thumbnail: thumbnailUrl,
      duration: uploadedVideo.duration || 0,
      owner: req.user._id,
      isPublished,
      isShort:
        session.isShort ||
        (typeof uploadedVideo.width === "number" &&
          typeof uploadedVideo.height === "number" &&
          uploadedVideo.height > uploadedVideo.width &&
          (uploadedVideo.duration ?? 0) <= 60),
      contentHash: moderation.contentHash,
      moderationStatus: moderation.moderationStatus,
      moderationNotes: moderation.moderationNotes,
    });

    if (Array.isArray(session.playlistIds) && session.playlistIds.length > 0) {
      await Playlist.updateMany(
        { _id: { $in: session.playlistIds }, owner: req.user._id },
        { $addToSet: { videos: videoDoc._id } }
      );
    }

    await invalidateCachePrefix("videos");

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          video: videoDoc,
          moderation: {
            status: moderation.moderationStatus,
            notes: moderation.moderationNotes,
          },
        },
        moderation.moderationStatus === "flagged"
          ? "Video uploaded and held for moderation review"
          : "Video uploaded successfully"
      )
    );
  } finally {
    uploadSessions.delete(uploadId);
    await safeRemoveDir(session.sessionDir);
  }
});

export const cancelChunkedUpload = asyncHandler(async (req, res, next) => {
  const { uploadId } = req.params;
  const session = uploadSessions.get(uploadId);

  if (!session) {
    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Upload session already closed"));
  }

  if (session.ownerId !== req.user._id.toString()) {
    return next(new ApiError(403, "Unauthorized access to upload session"));
  }

  uploadSessions.delete(uploadId);
  await safeRemoveDir(session.sessionDir);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Upload session cancelled"));
});
