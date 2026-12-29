const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const db = require("../config/db");
const logger = require("../utils/logger");

const uploadDir = path.join(__dirname, "../uploads/");

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const ext = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        }[file.mimetype];

        cb(null, crypto.randomUUID() + ext);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(new Error("Invalid image type"));
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

// UPLOAD PROFILE PICTURE
exports.uploadPic = [
    upload.single("profile"),

    async (req, res) => {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Please select an image" });
        }

        const profile = `profiles/${req.file.filename}`;

        await db.execute(
            `UPDATE users SET user_profile = ? WHERE user_id = ?`,
            [profile, req.user.user_id]
        );

        res.json({ success: true, message: "Profile picture uploaded successfully", data: { user_profile: profile } });
    }
];

// GET MY PROFILE
exports.getMe = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, role FROM users WHERE user_id = ?`,
        [req.user.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ success: false, message: "user not found" });
    }

    res.json({ success: true, message: "Show user profile", data: rows[0] });
}

// GET ALL USER (ADMIN)
exports.list = async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, role FROM users ORDER BY user_id ASC`
    );

    res.json({ success: true, count: rows.length, data:rows });
};

// GET USER BY ID (ADMIN)
exports.getById = async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, role FROM users WHERE user_id = ?`,
        [req.params.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ success: false, message: "user not found" });
    }

    res.json({ success: true, count: rows.length, data: rows[0] });
}

// UPDATE USERS ROLE (ADMIN)
exports.updateRole = async (req, res) => {
    const { role } = req.body;
    const { user_id } = req.params;

    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    if (user_id === req.user.user_id) {
        return res.status(400).json({ success: false, message: "you cannot change your own role" });
    }

    const [result] = await db.execute(
        `UPDATE users SET role = ? WHERE user_id = ?`,
        [role, user_id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({ success: false, message: "suer not found" });
    }

    logger.info("user role update", {target_user_id: user_id, role, admin_id: req.user.user_id });

    res.json({ success: true, message: "user role updated successfully" });
};

// UPDATE PROFILE
exports.updateMe = async (req, res) => {
    const { user_name, user_email, user_tel, user_pass } = req.params;

    if (!user_name || !user_email || !user_email || !user_tel || !user_pass) {
        return res.status(400).json({ success: false, message: "field can't be empty" });
    }

    if (!/^\d{10}$/.test(user_tel)) {
        return res.status(400).json({ success: false, message: "invalid phone number" });
    }

    if (user_pass.length < 8) {
        return res.status(400).json({ success: false, message: "password can't lower than 8 character" });
    }

    const hashPW = await bcrypt.hash(user_pass, 12);
    const email = user_email.trim().toLowerCase();

    try {
        await db.execute(
            `UPDATE users SET user_name = ?, user_email = ?, user_tel = ?, user_pass = ? WHERE user_id = ?`,
            [user_name, email, user_tel, hashPW, req.user.user_id]
        );

        logger.info("Profile Updated", { user_id: req.user.user_id });

        res.json({ success: true, message: "profile updated successfully" });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ success: false, message: "user not found" });
        }

        throw error;
    }
};

// DELETE USER (ADMIN)
exports.deleteUser = async (req, res) => {
    const { user_id } = req.params;

    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    if (typeof user_id !== "string" || !/^\d{13}$/.test(user_id)) {
        return res.status(400).json({ success: false, message: "Invalid Citizen ID" });
    }

    if (user_id === req.user.user_id) {
        return res.status(400).json({ success: false, message: "you cannot delete your own account" });
    }

    const [rows] = await db.execute(
        `SELECT user_id FROM users WHERE user_id = ?`,
        [user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ success: false, message: "user not found" });
    }

    await db.execute(
        `DELETE FROM users WHERE user_id = ?`,
        [user_id]
    );

    logger.info("Delete user success", { target_user_id: user_id, admin_id: req.user.user_id });

    res.json({ success: true, message: "user delete successfully" });
};