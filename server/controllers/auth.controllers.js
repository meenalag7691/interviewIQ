import axios from "axios";
import jwt from "jsonwebtoken";
import genToken from "../config/token.js";
import User from "../models/user.model.js";

const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || "interviewiq-b9520";
const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let certCache = { certs: null, expiresAt: 0 };

async function getGoogleCerts() {
  if (certCache.certs && Date.now() < certCache.expiresAt) {
    return certCache.certs;
  }

  const response = await axios.get(GOOGLE_CERTS_URL, { timeout: 8000 });
  const cacheControl = response.headers["cache-control"] || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  certCache = {
    certs: response.data,
    expiresAt: Date.now() + Math.min(ttlMs, 6 * 3600 * 1000),
  };
  return certCache.certs;
}

async function verifyFirebaseIdToken(idToken) {
  const decodedHeader = jwt.decode(idToken, { complete: true });
  const kid = decodedHeader?.header?.kid;
  if (!kid) {
    throw new Error("Invalid Firebase token header");
  }

  const certs = await getGoogleCerts();
  const publicKey = certs[kid];
  if (!publicKey) {
    throw new Error("Signing certificate not found for token");
  }

  return jwt.verify(idToken, publicKey, {
    algorithms: ["RS256"],
    audience: FIREBASE_PROJECT_ID,
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
  });
}

function getCookieOptions() {
  const isProd =
    process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== "string") {
      return res.status(401).json({
        message: "Missing Firebase ID token",
      });
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    const email = decoded.email?.toLowerCase().trim();
    const name = (decoded.name || req.body?.name || email?.split("@")[0] || "User")
      .toString()
      .trim();

    if (!email || !decoded.email_verified) {
      return res.status(401).json({
        message: "A verified Google email is required",
      });
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email });
    }

    const token = genToken(user._id);
    res.cookie("token", token, getCookieOptions());

    return res.status(200).json(user);
  } catch (error) {
    console.error("Google auth error:", error.message);
    return res.status(401).json({
      message: "Authentication failed. Please sign in again.",
    });
  }
};

export const logOut = async (req, res) => {
  try {
    const { maxAge, ...clearOpts } = getCookieOptions();
    res.clearCookie("token", clearOpts);

    return res.status(200).json({
      message: "Logout Successfully",
    });
  } catch (error) {
    console.error("Logout error:", error.message);
    return res.status(500).json({
      message: "Logout failed",
    });
  }
};
