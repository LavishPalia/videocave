import express from "express";
import {
  optionalVerifyToken,
  verifyToken,
} from "../middlewares/auth.middleware.js";
import {
  addVideoToPlaylist,
  createPlaylist,
  deletePlaylist,
  getPlaylistById,
  getUserPlaylists,
  removeVideoFromPlaylist,
  updatePlaylist,
  fetchPlaylistsWithVideoFlag,
  getUserPlaylistNames,
} from "../controllers/playlist.controller.js";

const router = express.Router();

router
  .route("/:playlistId")
  .get(optionalVerifyToken, getPlaylistById)
  .patch(verifyToken, updatePlaylist)
  .delete(verifyToken, deletePlaylist);

router
  .route("/add/:videoId/:playlistId")
  .patch(verifyToken, addVideoToPlaylist);
router
  .route("/remove/:videoId/:playlistId")
  .patch(verifyToken, removeVideoFromPlaylist);
router
  .route("/user/:userId/playlistNames")
  .get(verifyToken, getUserPlaylistNames);
router.route("/user/:userId").get(optionalVerifyToken, getUserPlaylists);
router
  .route("/contains-video/:videoId")
  .get(verifyToken, fetchPlaylistsWithVideoFlag);

router.route("/").post(verifyToken, createPlaylist);

export default router;
