import express from "express";
import { upload } from "../middlewares/multer.middleware.js";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import { cacheMiddleware } from "../utils/cache.js";
import {
  createTweet,
  deleteTweet,
  getFeedTweets,
  getUserTweets,
  updateTweet,
  votePoll,
} from "../controllers/tweet.controller.js";

const router = express.Router();

router.route("/").post(verifyToken, upload.single("image"), createTweet);
router
  .route("/feed")
  .get(optionalVerifyToken, cacheMiddleware("tweets", 60), getFeedTweets);
router.route("/user/:userId").get(optionalVerifyToken, getUserTweets);
router.route("/:tweetId/vote").post(verifyToken, votePoll);
router
  .route("/:tweetId")
  .patch(verifyToken, updateTweet)
  .delete(verifyToken, deleteTweet);

export default router;
