const router = require("express").Router();

const iotController = require("../controller/iot.controller");

// GET DATA
router.get("/", iotController.getAllIot);

module.exports = router;