const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const asyncHandler = require("../utils/asyncHandler");

const userController = require("../controllers/user.controller");

// USER PROFILE
router.get("/me", auth, asyncHandler(userController.getMe));
router.patch("/me", auth, asyncHandler(userController.updateMe));

//  ADMIN MANAGEMENT
router.get("/", auth, role("admin"), asyncHandler(userController.list));
router.get("/:user_id", auth, role("admin"), asyncHandler(userController.getById));
router.get("/:user_id/role", auth, role("admin"), asyncHandler(userController.updateRole));

module.exports = router;