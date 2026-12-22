
const router = require("express").Router();

const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const authController = require("../controllers/auth.controller");

// Public routes
router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));

// Protected routes
router.post("/refresh", auth, asyncHandler(authController.refresh));
router.post("/logout", auth, asyncHandler(authController.logout));

module.exports = router;