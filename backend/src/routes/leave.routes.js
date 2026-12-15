import { Router } from "express";
import pool from "../config/db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

// ส่งคำขอลา: user ส่งได้เฉพาะคำขอของตัวเอง
router.post("/", async (req, res, next) => {
  try {
    const { start_date, end_date, leave_type, reason } = req.body;
    const allowedTypes = ["ลากิจ", "ลาป่วย", "ลาคลอด", "ลาพักร้อน"];

    if (!start_date || !end_date || !allowedTypes.includes(leave_type)) {
      return res.status(400).json({ message: "กรุณาระบุวันที่เริ่ม/สิ้นสุด และประเภทการลาให้ถูกต้อง" });
    }
    const validDate = (value) => {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };
    if (!validDate(start_date) || !validDate(end_date) || end_date < start_date) {
      return res.status(400).json({ message: "ช่วงวันที่ลาไม่ถูกต้อง" });
    }

    const [result] = await pool.execute(
      `INSERT INTO data (user_id, date_time, end_date, status, reason, approval_status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [req.user.user_id, `${start_date} 00:00:00`, end_date, leave_type, reason || null]
    );
    res.status(201).json({ message: "ส่งคำขอลาสำเร็จ", leave_id: result.insertId });
  } catch (err) { next(err); }
});

// user เห็นเฉพาะคำขอของตัวเอง; manager/admin เห็นคำขอทั้งหมดในแผนกตัวเอง
router.get("/", async (req, res, next) => {
  try {
    let sql = `
      SELECT d.data_id, d.user_id, u.user_name, u.department,
             d.date_time AS start_date, d.end_date, d.status AS leave_type,
             d.reason, d.approval_status, d.approved_by, d.created_at
      FROM data d JOIN users u ON u.user_id = d.user_id`;
    let params = [];

    if (["admin", "manager"].includes(req.user.role)) {
      sql += " WHERE u.department = ?";
      params.push(req.user.department);
    } else {
      sql += " WHERE d.user_id = ?";
      params.push(req.user.user_id);
    }
    sql += " ORDER BY d.created_at DESC";
    const [rows] = await pool.execute(sql, params);
    res.json({ leaves: rows });
  } catch (err) { next(err); }
});

// อนุมัติ/ปฏิเสธ: manager หรือ admin และเฉพาะแผนกเดียวกัน
router.patch("/:id/decision", async (req, res, next) => {
  try {
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({ message: "ต้องเป็น manager หรือ admin" });
    }
    const { decision } = req.body;
    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ message: "decision ต้องเป็น approved หรือ rejected" });
    }

    const [result] = await pool.execute(
      `UPDATE data d JOIN users u ON u.user_id = d.user_id
       SET d.approval_status = ?, d.approved_by = ?
       WHERE d.data_id = ? AND u.department = ? AND d.approval_status = 'pending'`,
      [decision, req.user.user_id, req.params.id, req.user.department]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: "ไม่พบคำขอในแผนกของคุณ หรือคำขอถูกพิจารณาแล้ว" });
    }
    res.json({ message: decision === "approved" ? "อนุมัติคำขอแล้ว" : "ปฏิเสธคำขอแล้ว" });
  } catch (err) { next(err); }
});

export default router;
