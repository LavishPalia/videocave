import express from "express";
import multer from "multer";
import os from "os";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  cancelChunkedUpload,
  completeChunkedUpload,
  initChunkedUpload,
  uploadChunk,
} from "../controllers/upload.controller.js";

const CHUNK_TEMP_DIR = path.join(os.tmpdir(), "videocave-chunk-incoming");
fs.mkdirSync(CHUNK_TEMP_DIR, { recursive: true });

const chunkUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, CHUNK_TEMP_DIR),
    filename: (_req, _file, cb) =>
      cb(null, `part-${crypto.randomUUID()}`),
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per chunk
  },
});

const router = express.Router();

router.use(verifyToken);

router.route("/init").post(initChunkedUpload);
router.route("/chunk").post(chunkUpload.single("chunk"), uploadChunk);
router
  .route("/complete")
  .post(upload.single("thumbnail"), completeChunkedUpload);
router.route("/:uploadId").delete(cancelChunkedUpload);

export default router;
