import mongoose from "mongoose";

/**
 * Opens Mongoose's default connection to the configured MongoDB cluster.
 */
export async function connectToMongoDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB");
    return mongoose;
  } catch (err) {
    console.error("MongoDB connection error:", err);
    throw err;
  }
}

/**
 * Closes Mongoose's default connection during application shutdown.
 */
export async function disconnectFromMongoDB() {
  await mongoose.connection.close();
}

