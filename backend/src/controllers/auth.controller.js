const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { randomUUID } = require("crypto");

const asyncHandler = require("../utils/asyncHandler");

const hashToken = token =>
    crypto.createHash("sha256").update(token).digest("hex");

exports.register = asyncHandler(async (req, res) => {
    const {
        user_id,
        user_name,
        user_pass,
        user_tel,
        user_email
    } = req.body;

    if (!user_id || !user_name || !user_pass || !user_tel || !user_email) {
        return res.status(400).json({ success: false, message: "feild cannot be empty" });
    }

    if (!/^\d{13}$/.test(user_id)) {
        return res.status(400).json({ success: false, message: "Invalid citizen ID" });
    }

    if (!/^\d{10}$/.test(user_tel)) {
        return res.status(400).json({ success: false, message: "Invalid phone number" });
    }

    if (typeof user_name !== "string" ||
        typeof user_pass !== "string" ||
        typeof user_tel !== "string" ||
        typeof user_email !== "string" ||
        !user_name.trim() ||
        user_name.length > 100 ||
        user_pass.length < 8 ||
        user_tel.length > 10 ||
        user_email.length > 100
    ) {
        return res.status(400).json({ success: false, message: "Invalid Information" });
    }

    const [users] = await db.query(
        `SELECT * FROM users WHERE user_id = ?`,
        [user_id]
    );

    if (users.length > 0) {
        return res.status(401).json({ success: false, message: "this user is already exist." })
    }

    const email = user_email.trim().toLowerCase();

    const hashPW = await bcrypt.hash(user_pass, 12);

    try {
        await db.query(
            `INSERT INTO users (user_id, user_name, user_pass, user_tel, user_email, role) VALUES (?, ?, ?, ?, ?, ?)`,
            [user_id, user_name.trim(), hashPW, user_tel, email, "user"]
        );
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ success: false, message: "???" });
        }

        throw error;
    }

    res.status(201).json({ success: true, message: "Register Successfully" });
});

exports.login = asyncHandler(async (req, res) => {
    const {
        user_email,
        user_pass
    }= req.body;
    
    if (!user_email || !user_pass) {
        return res.status(400).json({ success: false, message: "feild cannot be empty" });
    }

    if (typeof user_email !== "string" ||
        typeof user_pass !== "string" ||
        user_pass.length < 8 ||
        user_email.length > 100
    ) {
        return res.status(400).json({ success: false, message: "Invalid Information" });
    }

    const [users] = await db.query(
        `SELECT * FROM users WHERE user_email = ?`,
        [user_email]
    );;

    if (!users.length) {
        return res.status(401).json({ success: false, message: "this user is not found." });
    }

    const user = users[0];

    const validPW = await bcrypt.compare(
        user_pass,
        user.user_pass
    );

    if (!validPW) {
        return res.status(401).json({ success: false, message: "Password Incorrect."});
    }

    const familyId = randomUUID();

    const token = jwt.sign(
        {
            sub: user.user_id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "8h",
            jwtid: randomUUID()
        }
    );

    const tokenHash = hashToken(token);
    const decoded = jwt.decode(token);

    await db.query(
        `INSERT INTO jwt_token (token_id, user_id, token_hash, token_family_id, token_expires_at) VALUES (?, ?, ?, ?, ?)`,
        [
            randomUUID(),
            user.user_id,
            tokenHash,
            familyId,
            new Date(decoded.exp * 1000).toISOString().slice(0, 19).replace("T", " ")
        ]
    );

    res.status(201).json({ success: true, message: "Login Successfully", token, user });
});

exports.refresh = asyncHandler(async (req, res) => {
    const [users] = await db.query(
        `SELECT user_id user_name, user_tel, user_email, user_pic, role FROM users WHERE user_id = ?`,
        [req.user.sub]
    );

    if (!users.length) {
        return res.status(404).json({ success: false, message: "User not found" })
    }

    res.json({ success: true, user:users[0] });
});

exports.logout = asyncHandler(async (req, res) => {
    await db.query(
        `UPDATE jwt_token SET token_revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND token_revoked_at IS NULL`,
        [req.tokenHash]
    );

    res.json({ success: true, message: "Logout Successfully" });
});