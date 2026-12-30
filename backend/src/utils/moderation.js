import crypto from "crypto";
import fs from "fs";
import { Video } from "../models/Video.model.js";

/**
 * Computes a streaming SHA-256 hash of a local file for exact duplicate /
 * piracy detection without loading the entire file into memory.
 */
export const computeFileHash = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });

// Basic keyword blocklist placeholder — replace or augment with an external
// moderation API (e.g. AWS Rekognition, Sightengine, Google Video Intelligence)
// when enabling automated frame/audio moderation in production.
const BLOCKED_TERMS = ["[pirated]", "[camrip]", "full movie leaked"];

/**
 * Runs lightweight synchronous content moderation and SHA-256 duplicate/piracy
 * checks against existing Video documents.
 */
export const runModerationAndPiracyCheck = async ({
  filePath,
  title = "",
  description = "",
  ownerId,
}) => {
  const notes = [];
  let status = "approved";
  let contentHash = null;

  try {
    if (filePath && fs.existsSync(filePath)) {
      contentHash = await computeFileHash(filePath);
      const duplicate = await Video.findOne({ contentHash })
        .select("_id title owner")
        .lean();

      if (duplicate) {
        status = "flagged";
        if (duplicate.owner?.toString() === ownerId?.toString()) {
          notes.push(
            `Possible duplicate of your existing video "${duplicate.title}"`
          );
        } else {
          notes.push(
            `Exact file hash matches an existing upload (potential copyright/piracy match: ${duplicate._id})`
          );
        }
      }
    }
  } catch (err) {
    console.error("Content hash check failed:", err?.message || err);
    notes.push("Hash check skipped due to read error");
  }

  const combinedText = `${title} ${description}`.toLowerCase();
  const matchedTerm = BLOCKED_TERMS.find((term) => combinedText.includes(term));
  if (matchedTerm) {
    status = "flagged";
    notes.push(`Metadata flagged moderation term: "${matchedTerm}"`);
  }

  return {
    contentHash,
    moderationStatus: status,
    moderationNotes: notes.join("; "),
  };
};
