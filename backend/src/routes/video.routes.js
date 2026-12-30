import express from "express";
import { upload } from "../middlewares/multer.middleware.js";
import {
  deleteVideo,
  getAllVideos,
  getShorts,
  getSuggestedVideos,
  getVideoById,
  getPublishedVideosByChannel,
  publishVideo,
  togglePublishStatus,
  updateVideo,
  getVideosDataByChannel,
  searchVideosAndChannels,
} from "../controllers/video.controller.js";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import { cacheMiddleware } from "../utils/cache.js";

const router = express.Router();

router.route("/").post(
  verifyToken,
  upload.fields([
    {
      name: "videoFile",
      maxCount: 1,
    },
    {
      name: "thumbnail",
      maxCount: 1,
    },
  ]),
  publishVideo
);

router
  .route("/u/:userId/published")
  .get(optionalVerifyToken, getPublishedVideosByChannel);
router.route("/u/:userId/all").get(verifyToken, getVideosDataByChannel);

router
  .route("/search")
  .get(optionalVerifyToken, cacheMiddleware("videos", 30), searchVideosAndChannels);
router
  .route("/shorts")
  .get(
    optionalVerifyToken,
    cacheMiddleware("videos", 45, { skipAuthenticated: true }),
    getShorts
  );
router
  .route("/suggested/:videoId")
  .get(optionalVerifyToken, cacheMiddleware("videos", 60), getSuggestedVideos);

router
  .route("/:videoId")
  .get(optionalVerifyToken, getVideoById)
  .patch(verifyToken, upload.single("thumbnail"), updateVideo)
  .delete(verifyToken, deleteVideo);

router
  .route("/toggle/publish/:videoId")
  .patch(verifyToken, togglePublishStatus);

router
  .route("/")
  .get(optionalVerifyToken, cacheMiddleware("videos", 60), getAllVideos);

export default router;
