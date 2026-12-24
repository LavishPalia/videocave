import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const safeUnlink = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (unlinkErr) {
    console.error("Failed to remove temp file:", filePath, unlinkErr);
  }
};

const uploadOnCloudinary = async (localFilePath) => {
  if (!localFilePath) return null;
  try {
    const fileMetaData = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
    });

    safeUnlink(localFilePath);
    return fileMetaData;
  } catch (err) {
    safeUnlink(localFilePath);
    console.error("Cloudinary upload failed:", err);
    return null;
  }
};

const deleteFromCloudinary = async (url, resourceType = "image") => {
  if (!url || typeof url !== "string") {
    return null;
  }

  try {
    const resourcePublicId = url.split("/").pop().split(".")[0];
    if (!resourcePublicId) return null;

    return await cloudinary.uploader.destroy(resourcePublicId, {
      resource_type: resourceType,
    });
  } catch (err) {
    console.error("Cloudinary delete failed:", err);
    return null;
  }
};

export { uploadOnCloudinary, deleteFromCloudinary };
