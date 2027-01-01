const router = require("express").Router();

const auth = require("../middleware/auth");
const role = require("../middleware/role");

const asyncHandler = require("../utils/asyncHandler");

const userController = require("../controller/user.controller");

// USER PROFILE
router.get("/me", auth, asyncHandler(userController.getMe));
router.patch("/me", auth, userController.updateMe);

// ADMIN MANAGMENT
router.get("/", auth, role("Admin"), asyncHandler(userController.list));
router.get("/:user_id", auth, role("Admin"), asyncHandler(userController.getById));
router.patch("/:user_id/role", auth, role("Admin"), asyncHandler(userController.updateRole));
router.delete("/:user_id", auth, role("Admin"), asyncHandler(userController.deleteUser));

module.exports = router;