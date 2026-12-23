const db = require("../config/db");
const logger = require("../utils/logger");

// GET MY PROFILE
exports.getMe = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users WHERE user_id = ?`,
        [req.user.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ message: "User not found" });
    }

    res.json({ success: true, data: rows[0] });
};

exports.updateMe = async (req, res) => {
    const { user_tel, user_email } = req.body;

    if (!/^\d{10}$/.test(user_tel || "")) {
        return res.status(400).json({ message: "Invalid phone number" });
    }

    if (!user_email || user_email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user_email)) {
        return res.status(400).json({ message: "Invalid email address" });
    }

    try {
        await db.execute(
            `UPDATE users SET user_tel = ?, user_email = ? WHERE user_id = ?`,
            [suer_tel, user_email, req.user.user_id]
        );

        logger.info("Profile Update", { user_id: req.user.user_id });

        res.json({ message: "Profile update successfully" });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Email already exists" });
        }

        throw error;
    }
};

// GET ALL USERS (ADMIN)
exports.list = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users ORDER BY user_name ASC`
    );

    res.json({ success: true, count: rows.length, data: rows });
};

// GET USER BY ID (ADMIN)
exports.getById = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT user_id, user_name, user_tel, user_email, user_pic, role FROM users WHERE user_id = ?`,
        [req.params.user_id]
    );

    if (!rows.length) {
        return res.status(404).json({ message: "User not found" });
    }

    res.json({ success: true,  data: rows[0] });
}

// UPDATE USER ROLE (ADMIN)
exports.updateRole = async (req, res) => {
    const { role } = req.body;
    const { user_id } = req.params;

    if (!["admin", "it", "user"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    if (user_id === req.user.user_id) {
        return res.status(400).json({ message: "You cannot change your own role" });
    }

    const [result] = await db.execute(
        `UPDATE users SET role = ? WHERE user_id = ?`,
        [role, user_id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({ message: "User not found" });
    }

    logger.info("User role updated", { target_user_id: user_id, role, admin_id: req.user.user_id });

    res.json({ message: "User role updated successfully" });
};