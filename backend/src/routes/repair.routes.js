const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");

const repair = require("../controllers/repair.controller");

router.post("/", authMiddleware, authorize("admin", "it", "user"), repair.create);
router.get("/", authMiddleware, authorize("admin", "it"), repair.getALL);
router.delete("/:id", authMiddleware, authorize("admin"), repair.remove);

module.exports = router;