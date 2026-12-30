import "dotenv/config";
import connectDB from "./db/index.js";
import { connectRedis } from "./utils/cache.js";
import app from "./app.js";

await connectDB();
await connectRedis();

const port = process.env.PORT || 8000;
app.listen(port, () => console.log(`server is running on port ${port}`));
