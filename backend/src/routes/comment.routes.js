import express from "express";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import {
  addComment,
  deleteComment,
  getVideoComments,
  updateComment,
} from "../controllers/comment.controller.js";

const router = express.Router();

router
  .route("/:videoId")
  .get(optionalVerifyToken, getVideoComments)
  .post(verifyToken, addComment);

router
  .route("/c/:commentId")
  .patch(verifyToken, updateComment)
  .delete(verifyToken, deleteComment);

export default router;
