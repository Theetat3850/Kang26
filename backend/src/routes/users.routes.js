import { Router } from "express";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { authenticate, allowRoles } from "../middleware/auth.js";
import { isValidDepartmentRole } from "../utils/departmentRole.js";

const router = Router();
router.use(authenticate, allowRoles("admin"));

// สร้างบัญชีโดย admin เท่านั้น
router.post("/", async (req, res, next) => {
  try {
    const { user_id, user_name, password, user_tel, user_email, role, department } = req.body;
    if (!user_id || !user_name || !password || !user_tel || !user_email || !role || !department) {
      return res.status(400).json({ message: "กรอกข้อมูลผู้ใช้ให้ครบ" });
    }
    if (password.length < 8) return res.status(400).json({ message: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" });
    if (!isValidDepartmentRole(department, role)) {
      return res.status(400).json({ message: "Role ไม่ตรงกับ Department ที่กำหนด" });
    }

    const hash = await bcrypt.hash(password, 12);
    await pool.execute(
      `INSERT INTO users (user_id, user_name, user_pass, user_tel, user_email, role, department)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user_id, user_name, hash, user_tel, user_email, role, department]
    );
    res.status(201).json({ message: "สร้างผู้ใช้สำเร็จ" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "user_id หรือ email นี้มีอยู่แล้ว" });
    next(err);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const [users] = await pool.execute(
      `SELECT user_id, user_name, user_tel, user_email, role, department, user_pic FROM users ORDER BY user_name`
    );
    res.json({ users });
  } catch (err) { next(err); }
});

export default router;
