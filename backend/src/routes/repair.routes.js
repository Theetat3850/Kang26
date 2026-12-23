
const router = require("express").Router();

const auth = require("../middleware/auth");
const role = require("../middleware/role");
const asyncHandler = require("../utils/asyncHandler");

const repairController = require("../controllers/repair.controller");

// All authenticated users
router.post("/", auth, asyncHandler(repairController.create));
router.get("/", auth, asyncHandler(repairController.list));
router.get("/:id", auth, asyncHandler(repairController.getById));

// IT and Admin only
router.patch(
  "/:id/status",
  auth,
  role("it", "admin"),
  asyncHandler(repairController.updateStatus)
);

module.exports = router;
