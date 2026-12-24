import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const TEMP_UPLOAD_DIR = path.join(os.tmpdir(), "videocave-uploads");
fs.mkdirSync(TEMP_UPLOAD_DIR, { recursive: true });

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-matroska",
  "video/x-msvideo",
]);

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, TEMP_UPLOAD_DIR);
  },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${file.fieldname}-${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (file.fieldname === "videoFile") {
    if (ALLOWED_VIDEO_TYPES.has(file.mimetype)) return cb(null, true);
    return cb(new ApiError(400, "Unsupported video file format"));
  }
  if (ALLOWED_IMAGE_TYPES.has(file.mimetype)) return cb(null, true);
  return cb(new ApiError(400, "Unsupported image file format"));
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB max per file
  },
});

const collectUploadedFilePaths = (req) => {
  const paths = [];
  if (req.file?.path) paths.push(req.file.path);
  if (Array.isArray(req.files)) {
    for (const file of req.files) {
      if (file?.path) paths.push(file.path);
    }
  } else if (req.files && typeof req.files === "object") {
    for (const fieldFiles of Object.values(req.files)) {
      if (Array.isArray(fieldFiles)) {
        for (const file of fieldFiles) {
          if (file?.path) paths.push(file.path);
        }
      }
    }
  }
  return paths;
};

export const cleanupTempFiles = (req, res, next) => {
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    for (const filePath of collectUploadedFilePaths(req)) {
      fs.promises.unlink(filePath).catch((err) => {
        if (err?.code !== "ENOENT") {
          console.error("Failed to remove temp upload:", filePath, err);
        }
      });
    }
  };
  res.on("finish", cleanup);
  res.on("close", cleanup);
  next();
};
