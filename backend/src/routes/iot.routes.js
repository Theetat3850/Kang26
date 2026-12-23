
const router = require("express").Router();

const iotAuth = require("../middleware/iotAuth");
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const asyncHandler = require("../utils/asyncHandler");

const iotController = require("../controllers/iot.controller");

// Receive data from ESP32 / Node-RED
router.post(
  "/telemetry",
  iotAuth,
  asyncHandler(iotController.receiveTelemetry)
);

// View sensor data
router.get(
  "/",
  auth,
  role("admin", "it"),
  asyncHandler(iotController.list)
);

module.exports = router;
