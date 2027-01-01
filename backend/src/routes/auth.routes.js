const router = require("express").Router();

const refreshAuth = require("../middleware/refreshAuth");
const asyncHandler = require("../utils/asyncHandler");

const authController = require("../controller/auth.controller");

// PUBLIC ROUTES
router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));

// PROTECTED ROUTES
router.post("/refresh", refreshAuth, asyncHandler(authController.refresh));
router.post("/logout", refreshAuth, asyncHandler(authController.logout));

module.exports = router;