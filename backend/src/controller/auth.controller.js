const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { randomUUID } = require("crypto");

const db = require("../config/db");
const logger = require("../utils/logger");

const hashToken = token =>
    crypto.createHash("sha256").update(token).digest("hex");

// CREATE TOKEN
const createToken = (user, familyId) => {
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

    return {
        token,
        tokenHash: hashToken(token),
        familyId,
        expiresAt: new Date(jwt.decode(token).exp * 1000)
    };
};

// SAVE TOKEN
const saveToken = async (connection, userId, tokenData) => {
    await connection.execute(
        `INSERT INTO jwt_token (user_id, token_hash, token_family_id, token_expires_at) VALUES (?, ?, ?, ?)`,
        [
            userId,
            tokenData.tokenHash,
            tokenData.familyId,
            tokenData.expiresAt
        ]
    );
};

// REGISTER
exports.register = async (req, res) => {
    const { user_id, user_name, user_pass, user_tel, user_email } = req.body;

    if (!user_id || !user_name || !user_pass || !user_tel || !user_email) {
        return res.status(400).json({ success: false, message: "field can't be empty" });
    }

    if (!/^\d{13}$/.test(user_id)) {
        return res.status(400).json({ success: false, message: "Invalid Citizen ID" });
    }

    if (!/^\d{10}$/.test(user_tel)) {
        return res.status(400).json({ success: false, message: "Invalid phone nummber" });
    }

    if (user_pass.length < 8) {
        return res.status(400).json({ success: false, message: "password can't lower than 8 character" });
    }

    const hashPW = await bcrypt.hash(user_pass, 12);
    const email = user_email.trim().toLowerCase();

    // ADD USER
    try {
        await db.execute(
            `INSERT INTO users (user_id, user_name, user_email, user_pass, user_tel, role) VALUES (?, ?, ?, ?, ?, ?)`,
            [user_id, user_name, email, hashPW, user_tel, "user"]
        )

        logger.info("user Registered", { user_id });

        res.status(201).json({ success: true, message: "Register Successfully" });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY" ) {
            res.status(401).json({ success: false, message: "this user is already exixts" });
        }

        throw error;
    }
};

// LOGIN
exports.login = async (req, res) => {
    const { user_id, user_pass } = req.body;

    if (!user_id || !user_pass) {
        return res.status(400).json({ success: false, message: "field can't be empty" });
    }

    const [users] = await db.execute(
        `SELECT * FROM users WHERE user_id =? LIMIT 1`,
        [user_id]
    );

    if (!users.length || !(await bcrypt.compare(user_pass, users[0].user_pass))) {
        return res.status(401).json({ success: false, message: "Invalid Citizen ID or Password" });
    }

    const user = users[0];
    const familyId = randomUUID();
    const tokenData = createToken(user, familyId);

    await saveToken(db, user.user_id, tokenData);

    logger.info("User logged in", { user_id: user.user_id });

    res.json({ success: true, message: "Login successfully", token: tokenData.token });
};

// LOGOUT
exports.logout = async (req, res) => {
    await db.execute(
        `UPDATE jwt_token SET token_revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND token_revoked_at IS NULL`,
        [req.tokenHash]
    );
    res.json({ success: true, message: "Logout successfully" });
};

// REFRESH
exports.refresh = async (req, res) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [tokens] = await connection.execute(
            `SELECT * FROM jwt_token WHERE token_hash = ? AND token_revoked_at IS NULL AND token_expires_at > UTC_TIMESTAMP() FOR UPDATE`,
            [req.tokenHash]
        );

        if (!tokens.length) {
            await connection.rollback();

            return res.status(401).json({ success: false, message: "Invalid to expired token" });
        }

        const oldToken = tokens[0];

        const [users] = await connection.execute(
            `SELECT user_id, user_name, user_email, user_tel FROM users WHERE user_id = ?`,
            [oldToken.user_id]
        );

        if (!users.length) {
            await connection.rollback();

            return res.status(401).json({ success: false, message: "user not found" });
        }

        const tokenData = createToken(users[0], oldToken.token_family_id);

        await connection.execute(
            `UPDATE jwt_token SET token_revoked_at = UTC_TIMESTAMP() WHERE token_id = ? AND token_revoked_at IS NULL`,
            [oldToken.token_id]
        );

        await saveToken(connection, oldToken.user_id, tokenData);

        await connection.commit();

        logger.info("Token Refreshed", { user_id: oldToken.user_id });

        return res.status(200).json({ success: true, token: tokenData.token });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};