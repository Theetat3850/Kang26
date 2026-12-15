import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import pool from "../config/db.js";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

export async function authenticate(req, res, next) {
  const token = req.cookies?.access_token ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7) : null);

  if (!token) return res.status(401).json({ message: "กรุณาเข้าสู่ระบบ" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const tokenHash = sha256(token);
    const [sessions] = await pool.execute(
      `SELECT token_id FROM jwt_token
       WHERE token_hash = ? AND token_revoked_at IS NULL
         AND token_expires_at > UTC_TIMESTAMP()
       LIMIT 1`,
      [tokenHash]
    );

    if (!sessions[0]) {
      return res.status(401).json({ message: "Session ถูกยกเลิกหรือหมดอายุแล้ว" });
    }

    req.user = payload;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token ไม่ถูกต้องหรือหมดอายุ" });
    }
    return next(error);
  }
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "ไม่มีสิทธิ์ใช้งาน" });
  }
  next();
};
