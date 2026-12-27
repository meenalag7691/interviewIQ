import multer from "multer";

// Use in-memory storage so PDF uploads work on Vercel's read-only serverless
// filesystem and never write unsanitized filenames to disk.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfExt = /\.pdf$/i.test(file.originalname || "");
  if (isPdfMime && isPdfExt) {
    cb(null, true);
  } else {
    const err = new Error("Only PDF files are allowed.");
    err.status = 400;
    cb(err, false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
});
