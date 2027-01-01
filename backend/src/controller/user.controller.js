const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const db = require("../config/db");
const logger = require("../utils/logger");
const asyncHandler = require("../utils/asyncHandler");

const uploadDir = path.join(__dirname, "../uploads/profiles/");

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

// GET MY PROFILE
exports.getMe = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users WHERE user_id = ?`,
        [req.user.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ success: false, message: "user not found" });
    }

    res.json({ success: true, message: "Show user profile", data: rows[0] });
}

// GET ALL USER (Admin)
exports.list = async (req, res) => {
    if (!req.user || req.user.role !== "Admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users ORDER BY user_id ASC`
    );

    res.json({ success: true, count: rows.length, data:rows });
};

// GET USER BY ID (Admin)
exports.getById = async (req, res) => {
    if (!req.user || req.user.role !== "Admin") {
        return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users WHERE user_id = ?`,
        [req.params.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ success: false, message: "user not found" });
    }

    res.json({ success: true, count: rows.length, data: rows[0] });
}

// UPDATE MY PROFILE
exports.updateMe = [
    upload.single("user_pic"),

    asyncHandler(async (req, res) => {
        const { user_name, user_email, user_tel, user_pass } = req.body;

        const updates = [];
        const values = [];

        // UPDATE USER NAME
        if (user_name !== undefined) {
            if (!user_name.trim()) {
                return res.status(400).json({ success: false, message: "invalid user name" });
            }

            updates.push("user_name = ?");
            values.push(user_name.trim());
        }

        // UPDATE EMAIL
        if (user_email !== undefined) {
            const email = user_email.trim().toLowerCase();

            if (!email) {
                return res.status(400).json({ success: false, message: "invalid email" });
            }

            updates.push("user_email = ?");
            values.push(email);
        }

        // UPDATE PHONE
        if (user_tel !== undefined) {
            if (!/^\d{10}$/.test(user_tel)) {
                return res.status(400).json({ success: false, message: "invalid phone number" });
            }

            updates.push("user_tel = ?");
            values.push(user_tel);
        }

        // UPDATE PASSWORD
        if (user_pass !== undefined) {
            if (user_pass.length < 8) {
                return res.status(400).json({ success: false, message: "password must be at least 8 characters" });
            }

            const hashPW = await bcrypt.hash(user_pass, 12);

            updates.push("user_pass = ?");
            values.push(hashPW);
        }

        // UPDATE PROFILE IMAGE
        if (req.file) {
            const profile = `profiles/${req.file.filename}`;

            updates.push("user_pic = ?");
            values.push(profile);
        }

        // CHECK EMPTY UPDATE
        if (updates.length === 0) {
            return res.status(400).json({ success: false, message: "no data provided" });
        }

        try {
            values.push(req.user.user_id);

            const [result] = await db.execute(
                `UPDATE users SET ${updates.join(", ")} WHERE user_id = ?`,
                values
            );

            if (!result.affectedRows) {
                return res.status(404).json({ success: false, message: "user not found" });
            }

            logger.info("Profile Updated", { user_id: req.user.user_id });

            res.json({ success: true, message: "profile updated successfully" });

        } catch (error) {
            if (error.code === "ER_DUP_ENTRY") {
                return res.status(409).json({ success: false, message: "email or phone number already exists" });
            }

            throw error;
        }
    })
];


// DELETE USER (Admin)
exports.deleteUser = async (req, res) => {
    const { user_id } = req.params;

    if (!req.user || req.user.role !== "Admin") {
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