import express from "express";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import {
  getLikedVideos,
  getVideoLikeCount,
  toggleCommentLike,
  toggleTweetLike,
  toggleVideoLike,
} from "../controllers/like.controller.js";

const router = express.Router();

router.route("/toggle/v/:videoId").post(verifyToken, toggleVideoLike);
router.route("/toggle/c/:commentId").post(verifyToken, toggleCommentLike);
router.route("/toggle/t/:tweetId").post(verifyToken, toggleTweetLike);
router.route("/videos").get(verifyToken, getLikedVideos);
router.route("/v/:videoId").get(optionalVerifyToken, getVideoLikeCount);

export default router;
