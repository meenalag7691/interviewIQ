import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import connectDb from "./config/connectDb.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  allowedOrigins.push("http://localhost:5173");
}

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests with no Origin header.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// Lightweight health check (does not expose secrets or internal config).
app.get("/api/health", (req, res) => {
  const missing = ["MONGODB_URL", "JWT_SECRET", "OPENROUTER_API_KEY"].filter(
    (k) => !process.env[k],
  );
  res.status(200).json({
    ok: true,
    configured: missing.length === 0,
  });
});

// Ensure MongoDB connection is ready for serverless requests.
app.use("/api", async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);
    res.status(503).json({ message: "Service temporarily unavailable" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);

// Clean error handler (Multer limits, invalid MIME type, etc.)
app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "PDF file must be 5 MB or smaller." });
  }
  const status = err?.status || 500;
  console.error("Unhandled server error:", err?.message);
  return res.status(status).json({
    message: status < 500 ? err.message : "Internal server error",
  });
});

// Listen locally; on Vercel export `app` as a serverless function handler.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    connectDb().catch((err) =>
      console.error("Initial DB connection failed:", err.message),
    );
  });
}

export default app;
