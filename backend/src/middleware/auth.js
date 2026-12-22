
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const db = require("../config/db");

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid token"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const [rows] = await db.execute(
      `SELECT
         u.user_id,
         u.user_name,
         u.user_email,
         u.role,
         u.user_pic,
         t.token_family_id
       FROM jwt_token t
       JOIN users u ON u.user_id = t.user_id
       WHERE t.token_hash = ?
       AND t.token_revoked_at IS NULL
       AND t.token_expires_at > UTC_TIMESTAMP()
       LIMIT 1`,
      [tokenHash]
    );

    if (!rows.length || decoded.sub !== rows[0].user_id) {
      return res.status(401).json({
        success: false,
        message: "Invalid or revoked token"
      });
    }

    req.user = {
      user_id: rows[0].user_id,
      user_name: rows[0].user_name,
      user_email: rows[0].user_email,
      role: rows[0].role,
      user_pic: rows[0].user_pic
    };

    req.tokenHash = tokenHash;
    req.tokenFamilyId = rows[0].token_family_id;

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    next(error);
  }
};
