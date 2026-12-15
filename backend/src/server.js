import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.routes.js";
import leaveRoutes from "./routes/leave.routes.js";
import userRoutes from "./routes/users.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import pool from "./config/db.js";
import { notFound, errorHandler } from "./middleware/error.js";

dotenv.config();
// if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
//   throw new Error("JWT_SECRET ต้องมีความยาวอย่างน้อย 32 ตัวอักษร");
// }

const app = express();
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
      .split(",").map((value) => value.trim()).filter(Boolean);
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("CORS origin is not allowed"));
  },
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "ลองเข้าสู่ระบบมากเกินไป กรุณารอ 15 นาที" }
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "error", database: "disconnected" });
  }
});
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/users", userRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/uploads", express.static("uploads", { fallthrough: false, maxAge: "1d" }));

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Take Leave API running on port ${port}`));
