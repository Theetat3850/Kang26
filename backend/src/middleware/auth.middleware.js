
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const db = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");

const hashToken = token =>
    crypto.createHash("sha256").update(token).digest("hex");

const authMiddleware = asyncHandler(async (req, res, next) => {

    // 1. Get Authorization Header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Token required"
        });
    }

    // 2. Verify JWT
    let decoded;

    try {
        console.log("JWT_SECRET exists:", !!process.env.JWT_SECRET);

        console.log("Authorization Header:", authHeader);
        console.log("Token length:", token.length);
        console.log("Token parts:", token.split(".").length);

        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        console.log("JWT verified:", decoded);

    } catch (error) {
        console.log("JWT Verify Error:", error.name);
        console.log("JWT Error Message:", error.message);

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            });
        }

        throw error;
    }

    // 3. Hash Token
    const tokenHash = hashToken(token);

    // 4. Check Token in Database
    const [tokens] = await db.query(
        `SELECT token_id, token_family_id
         FROM jwt_token
         WHERE token_hash = ?
         AND token_revoked_at IS NULL
         AND token_expires_at > UTC_TIMESTAMP()`,
        [tokenHash]
    );

    if (!tokens.length) {
        return res.status(401).json({
            success: false,
            message: "Token expired or revoked"
        });
    }

    // 5. Set Request Data
    req.user = decoded;
    req.tokenHash = tokenHash;
    req.tokenFamilyId = tokens[0].token_family_id;

    // 6. Continue
    next();

});

module.exports = authMiddleware;
