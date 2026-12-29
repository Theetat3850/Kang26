const router = require("express").Router();

const auth = require("../middleware/auth");
const role = require("../middleware/role");

const asyncHandler = require("../utils/asyncHandler");

const userController = require("../controller/user.controller");

// USER PROFILE
router.get("/me", auth, asyncHandler(userController.getMe));
router.patch("/me", auth, asyncHandler(userController.updateMe));
router.post("/me/profile-picture", auth, asyncHandler(userController.uploadPic));

// ADMIN MANAGMENT
router.get("/", auth, role("admin"), asyncHandler(userController.list));
router.get("/:user_id", auth, role("admin"), asyncHandler(userController.getById));
router.patch("/:user_id/role", auth, role("admin"), asyncHandler(userController.updateRole));
router.delete("/:user_id", auth, role("admin"), asyncHandler(userController.deleteUser));

module.exports = router;