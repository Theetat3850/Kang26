import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";
import { isValidDepartmentRole } from "../utils/departmentRole.js";

const router = Router();

router.post("/login", async (req, res, next) => {
  try {
    const { user_id, password, department, role } = req.body;
    if (!user_id || !password) {
      return res.status(400).json({ message: "กรุณากรอก user_id และ password" });
    }

    const [rows] = await pool.execute(
      `SELECT user_id, user_name, user_pass, role, department, user_email
       FROM users WHERE user_id = ? LIMIT 1`, [user_id]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ message: "ข้อมูลเข้าสู่ระบบไม่ถูกต้อง" });

    // เช็ก password ก่อน แล้วจึงเช็ก department/role ที่ client ส่งมาเทียบกับ DB
    const passwordOK = await bcrypt.compare(password, user.user_pass);
    if (!passwordOK) {
      return res.status(401).json({ message: "ข้อมูลเข้าสู่ระบบไม่ถูกต้อง" });
    }

    if (!isValidDepartmentRole(user.department, user.role)) {
      return res.status(403).json({ message: "บัญชีมี Department/Role ในระบบไม่สัมพันธ์กัน กรุณาติดต่อผู้ดูแล" });
    }

    // department/role เป็น optional สำหรับตรวจความตรงกันเท่านั้น; สิทธิ์จริงยึดค่าจาก DB เสมอ
    if ((department && department !== user.department) || (role && role !== user.role)) {
      return res.status(403).json({
        message: "Department หรือ Role ไม่ตรงกับบัญชีนี้",
      });
    }

    const token = jwt.sign({
      user_id: user.user_id,
      role: user.role,
      department: user.department
    }, process.env.JWT_SECRET, { expiresIn: "2h", jwtid: randomUUID() });
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const tokenFamilyId = randomUUID();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    await pool.execute(
      `INSERT INTO jwt_token (user_id, token_hash, token_family_id, token_expires_at)
       VALUES (?, ?, ?, ?)`,
      [user.user_id, tokenHash, tokenFamilyId, expiresAt]
    );

    res.cookie("access_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.COOKIE_SAME_SITE || "lax",
      maxAge: 2 * 60 * 60 * 1000
    });

    res.json({
      message: "เข้าสู่ระบบสำเร็จ",
      user: {
        user_id: user.user_id,
        user_name: user.user_name,
        user_email: user.user_email,
        role: user.role,
        department: user.department
      }
    });
  } catch (err) { next(err); }
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = req.cookies?.access_token ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7) : null);
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await pool.execute(
        "UPDATE jwt_token SET token_revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND token_revoked_at IS NULL",
        [tokenHash]
      );
    }
  } catch (err) {
    return next(err);
  }
  res.clearCookie("access_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.COOKIE_SAME_SITE || "lax"
  });
  res.json({ message: "ออกจากระบบแล้ว" });
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT user_id, user_name, user_email, role, department
       FROM users WHERE user_id = ?`, [req.user.user_id]
    );
    if (!rows[0]) return res.status(401).json({ message: "ไม่พบบัญชีผู้ใช้" });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
});

export default router;
