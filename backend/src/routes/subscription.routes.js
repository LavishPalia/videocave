import express from "express";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import {
  getUserSubscriptions,
  getChannelSubscribers,
  toggleSubscription,
  getLatestVideoFromSubscribedChannels,
} from "../controllers/subscription.controller.js";

const router = express.Router();

router
  .route("/c/:channelId")
  .post(verifyToken, toggleSubscription)
  .get(optionalVerifyToken, getChannelSubscribers);

router.route("/u/:subscriberId").get(verifyToken, getUserSubscriptions);

router
  .route("/u/:subscriberId/latest")
  .get(verifyToken, getLatestVideoFromSubscribedChannels);

export default router;
