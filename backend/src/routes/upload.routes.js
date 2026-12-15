import { Router } from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import pool from "../config/db.js";
import { fileTypeFromFile } from "file-type";
import { authenticate } from "../middleware/auth.js";

const router = Router();
const uploadDirectory = path.resolve("uploads");
await fs.mkdir(uploadDirectory, { recursive: true });

const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("รองรับเฉพาะ JPG, PNG, WEBP"));
    }
    cb(null, true);
  }
});

router.post("/profile-picture", authenticate, upload.single("image"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "กรุณาแนบไฟล์ image" });

  let target;
  try {
    const type = await fileTypeFromFile(req.file.path);
    const extensionByMime = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp"
    };
    const extension = type && extensionByMime[type.mime];
    if (!extension) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: "ชนิดไฟล์จริงไม่ถูกต้อง" });
    }

    const filename = `${crypto.randomUUID()}${extension}`;
    target = path.join(uploadDirectory, filename);
    await fs.rename(req.file.path, target);
    await pool.execute(
      "UPDATE users SET user_pic = ? WHERE user_id = ?",
      [filename, req.user.user_id]
    );
    res.json({ message: "อัปโหลดรูปสำเร็จ", filename, url: `/uploads/${filename}` });
  } catch (err) {
    await fs.unlink(req.file.path).catch(() => {});
    if (target) await fs.unlink(target).catch(() => {});
    next(err);
  }
});

export default router;
