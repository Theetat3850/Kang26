const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const logger = require("../utils/logger");

module.exports = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({ success: false, message: "Token Required" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            ignoreExpiration: true
        });

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

        const [rows] = await db.execute(
            `SELECT
                u.user_id,
                u.user_name,
                u.user_email,
                u.user_tel,
                t.token_family_id
            FROM jwt_token t
            JOIN users u ON u.user_id = t.user_id
            WHERE t.token_hash = ?
                AND t.user_id = ?
                AND t.token_revoked_at IS NULL
                AND t.token_expires_at > UTC_TIMESTAMP()`,
            [tokenHash, decoded.sub]
        );

        if (!rows.length) {
            return res.status(401).json({ success: false, message: "Session expired or Revoked" });
        }

        req.user = rows[0];
        req.tokenHash = tokenHash;
        req.tokenFamilyId = rows[0].token_family_id;

        next();
    } catch (error) {
        logger.warn("Refresh authentication failed");
        return res.status(401).json({ success: false, message: "Invalid Token" })
    }
};