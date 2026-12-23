
const db = require("../config/db");
const logger = require("../utils/logger");

// RECEIVE SENSOR DATA
exports.receiveTelemetry = async (req, res) => {
  const {
    device_id,
    temperature,
    pressure,
    altitude
  } = req.body;

  // Validate required fields
  const values = {
    device_id,
    temperature,
    pressure,
    altitude
  };

  for (const [key, value] of Object.entries(values)) {
    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    ) {
      return res.status(400).json({
        success: false,
        message: `${key} is required`
      });
    }
  }

  // Validate column lengths
  if (
    String(device_id).length > 255 ||
    String(temperature).length > 10 ||
    String(pressure).length > 10 ||
    String(altitude).length > 10
  ) {
    return res.status(400).json({
      success: false,
      message: "Sensor data exceeds column length"
    });
  }

  await db.execute(
    `INSERT INTO iot
     (device_id, temperature, pressure, altitude)
     VALUES (?, ?, ?, ?)`,
    [
      String(device_id).trim(),
      String(temperature).trim(),
      String(pressure).trim(),
      String(altitude).trim()
    ]
  );

  logger.info("IoT telemetry received", {
    device_id: String(device_id).trim()
  });

  res.status(201).json({
    success: true,
    message: "Telemetry received successfully"
  });
};

// GET SENSOR DATA
exports.list = async (req, res) => {
  const [rows] = await db.execute(
    `SELECT device_id, temperature, pressure, altitude
     FROM iot`
  );

  res.json({
    success: true,
    count: rows.length,
    data: rows
  });
};
