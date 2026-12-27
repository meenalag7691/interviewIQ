import mongoose from "mongoose";

const cached = globalThis.__interviewIqMongoose || {
  conn: null,
  promise: null,
};
globalThis.__interviewIqMongoose = cached;

const connectDb = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const mongoUrl = process.env.MONGODB_URL;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL environment variable is not set");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUrl, { bufferCommands: false })
      .then((mongooseInstance) => {
        console.log("Database connected");
        return mongooseInstance;
      })
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

export default connectDb;
