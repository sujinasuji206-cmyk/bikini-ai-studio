import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import dotenv from "dotenv";
import crypto from "node:crypto";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
const PASSWORD = process.env.APP_PASSWORD;

if (!PASSWORD || PASSWORD.length < 16) {
  console.error("Set APP_PASSWORD in .env to a random password of at least 16 characters.");
  process.exit(1);
}

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: {
  directives: {
    defaultSrc: ["'self'"], imgSrc: ["'self'", "blob:", "data:"],
    styleSrc: ["'self'"], scriptSrc: ["'self'"], connectSrc: ["'self'"],
    objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"]
  }
}}));
app.use(express.json({ limit: "20kb" }));

// Small private, password-gated session. Use HTTPS if exposing this beyond localhost.
const sessions = new Map();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
app.post("/api/login", authLimiter, (req, res) => {
  const supplied = String(req.body?.password || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: "Incorrect password." });
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + 8 * 60 * 60 * 1000);
  res.cookie("studio_session", token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 });
  res.json({ ok: true });
});
app.post("/api/logout", (req, res) => {
  const token = req.headers["x-studio-session"];
  if (token) sessions.delete(token);
  res.clearCookie("studio_session");
  res.json({ ok: true });
});
function requireAuth(req, res, next) {
  const token = req.headers["x-studio-session"];
  const expires = sessions.get(token);
  if (!token || !expires || expires < Date.now()) return res.status(401).json({ error: "Please unlock the private studio." });
  next();
}
const upload = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});
app.use("/api", requireAuth);

app.post("/api/edit", upload.single("photo"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Upload a JPG, PNG, or WebP image (max 12 MB)." });
  const prompt = String(req.body.prompt || "").slice(0, 1000);
  // Safety gate: the product is for adults editing their own image or an image they have permission to edit.
  if (req.body.confirmAdult !== "true" || req.body.confirmConsent !== "true") {
    return res.status(400).json({ error: "Confirm that everyone depicted is an adult and you have permission to edit the image." });
  }
  // Provider integration intentionally fails closed until a real, vetted image-editing
  // API adapter is configured. Do not return a fake result or store the uploaded photo.
  if (process.env.AI_PROVIDER === "not-configured" || !process.env.AI_API_KEY) {
    return res.status(503).json({ error: "AI editing is not connected yet. Add a vetted image-editing provider adapter on the server; uploads are held in memory only and discarded after this request." });
  }
  return res.status(501).json({ error: "Provider credentials are present, but the provider adapter still needs implementation in server.js." });
});

app.use(express.static("public", { etag: true, maxAge: "1h" }));
app.listen(PORT, "127.0.0.1", () => console.log(`Bikini AI Studio running at http://127.0.0.1:${PORT}`));
