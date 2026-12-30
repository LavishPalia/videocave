import { isValidObjectId } from "mongoose";
import { Notification } from "../models/Notification.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Best-effort notification creator so notification issues never break
 * primary actions like liking, commenting, or subscribing.
 */
export const createNotification = async ({
  recipient,
  sender,
  type,
  message,
  video,
  comment,
  tweet,
}) => {
  try {
    if (!recipient || !sender) return null;
    if (recipient.toString() === sender.toString()) return null;

    return await Notification.create({
      recipient,
      sender,
      type,
      message,
      video,
      comment,
      tweet,
    });
  } catch (err) {
    console.error("Failed to create notification:", err?.message || err);
    return null;
  }
};

export const getNotifications = asyncHandler(async (req, res) => {
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);

  const [notifications, unreadCount, total] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("sender", "fullName userName avatar")
      .populate("video", "title thumbnail")
      .lean(),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    Notification.countDocuments({ recipient: req.user._id }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        notifications,
        unreadCount,
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        total,
      },
      "Notifications fetched successfully"
    )
  );
});

export const markAsRead = asyncHandler(async (req, res, next) => {
  const { notificationId } = req.params;
  if (!isValidObjectId(notificationId)) {
    return next(new ApiError(400, "Invalid notification ID"));
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notification) {
    return next(new ApiError(404, "Notification not found"));
  }

  return res
    .status(200)
    .json(new ApiResponse(200, notification, "Notification marked as read"));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "All notifications marked as read"));
});

export const deleteNotification = asyncHandler(async (req, res, next) => {
  const { notificationId } = req.params;
  if (!isValidObjectId(notificationId)) {
    return next(new ApiError(400, "Invalid notification ID"));
  }

  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: req.user._id,
  });

  if (!deleted) {
    return next(new ApiError(404, "Notification not found"));
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Notification deleted successfully"));
});
