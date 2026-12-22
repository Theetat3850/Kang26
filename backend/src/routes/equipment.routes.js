const router = require("express").Router();

const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const equipmentController = require("../controllers/equipment.controller");

// GET ALL
router.get("/", auth, asyncHandler(equipmentController.list));

// GET BY ID
router.get("/:id", auth, asyncHandler(equipmentController.getById));

module.exports = router;