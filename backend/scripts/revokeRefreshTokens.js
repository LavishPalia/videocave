/**
 * One-off: revoke every stored refresh token.
 *
 * Why: before the search-endpoint fix, GET /api/v1/videos/search returned each
 * matching video owner's full user document, including `refreshToken`. Anyone
 * holding one of those tokens could mint new access tokens. The refresh flow
 * compares the incoming token with the stored one, so clearing the stored
 * value invalidates every leaked token. Users simply sign in again.
 *
 * Run this AFTER the fix is deployed (otherwise new tokens could leak again):
 *
 *   node -r dotenv/config scripts/revokeRefreshTokens.js            # dry run
 *   node -r dotenv/config scripts/revokeRefreshTokens.js --confirm  # apply
 *
 * Already-issued access tokens are not stored and expire on their own
 * (ACCESS_TOKEN_EXPIRY).
 */
import mongoose from "mongoose";

const confirm = process.argv.includes("--confirm");

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set (run with: node -r dotenv/config ...)");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const users = mongoose.connection.db.collection("users");

const filter = { refreshToken: { $exists: true, $nin: [null, ""] } };
const count = await users.countDocuments(filter);

if (!confirm) {
  console.log(
    `Dry run: ${count} user(s) have a stored refresh token. Re-run with --confirm to revoke them.`
  );
} else {
  const result = await users.updateMany(filter, { $unset: { refreshToken: 1 } });
  console.log(`Revoked refresh tokens for ${result.modifiedCount} user(s).`);
}

await mongoose.disconnect();
