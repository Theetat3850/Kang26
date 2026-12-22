const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth.middleware");

// Register
router.post("/register", auth.register);

// Login
router.post("/login", auth.login);

// Refresh
router.post("/refresh", authMiddleware, auth.refresh);

// Logout
router.post("/logout", authMiddleware, auth.logout);

module.exports = router;