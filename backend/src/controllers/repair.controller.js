
const db = require("../config/db");
const logger = require("../utils/logger");

// CREATE REPAIR REQUEST
exports.create = async (req, res) => {
  const { equipment_id, repair_detail } = req.body;

  if (!equipment_id || !/^\d+$/.test(String(equipment_id))) {
    return res.status(400).json({
      success: false,
      message: "Invalid equipment_id"
    });
  }

  if (
    typeof repair_detail !== "string" ||
    !repair_detail.trim() ||
    repair_detail.length > 65535
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid repair_detail"
    });
  }

  const [equipment] = await db.execute(
    "SELECT equipment_id FROM equipment WHERE equipment_id = ?",
    [equipment_id]
    );

    if (!equipment.length) {
    return res.status(404).json({
        success: false,
        message: "Equipment not found"
    });
    }

  const [result] = await db.execute(
    `INSERT INTO repair_request
     (user_name, equipment_id, repair_detail)
     VALUES (?, ?, ?)`,
    [
      req.user.user_name,
      Number(equipment_id),
      repair_detail.trim()
    ]
  );

  logger.info("Repair request created", {
    user_id: req.user.user_id,
    repair_id: result.insertId || null
  });

  res.status(201).json({
    success: true,
    message: "Repair request created successfully"
  });
};

// GET REPAIR REQUESTS
exports.list = async (req, res) => {
  let sql = `
    SELECT
      r.repair_id,
      r.user_name,
      r.equipment_id,
      e.equipment_name,
      r.repair_detail,
      r.repair_status,
      r.reported_at
    FROM repair_request r
    JOIN equipment e ON e.equipment_id = r.equipment_id
  `;

  const params = [];

  // User can only see their own requests
  if (req.user.role === "user") {
    sql += " WHERE r.user_name = ?";
    params.push(req.user.user_name);
  }

  sql += " ORDER BY r.reported_at DESC";

  const [rows] = await db.execute(sql, params);

  res.json({
    success: true,
    count: rows.length,
    data: rows
  });
};

// GET REPAIR REQUEST BY ID
exports.getById = async (req, res) => {
  let sql = `
    SELECT
      r.repair_id,
      r.user_name,
      r.equipment_id,
      e.equipment_name,
      r.repair_detail,
      r.repair_status,
      r.reported_at
    FROM repair_request r
    JOIN equipment e ON e.equipment_id = r.equipment_id
    WHERE r.repair_id = ?
  `;

  const params = [req.params.id];

  // User can only view their own request
  if (req.user.role === "user") {
    sql += " AND r.user_name = ?";
    params.push(req.user.user_name);
  }

  const [rows] = await db.execute(sql, params);

  if (!rows.length) {
    return res.status(404).json({
      success: false,
      message: "Repair request not found"
    });
  }

  res.json({
    success: true,
    data: rows[0]
  });
};

// UPDATE REPAIR STATUS
exports.updateStatus = async (req, res) => {
  const { repair_status } = req.body;
  const { id } = req.params;

  const allowedStatuses = ["pending", "in progress", "done"];

  if (!allowedStatuses.includes(repair_status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid repair status"
    });
  }

  const [rows] = await db.execute(
    "SELECT repair_id FROM repair_request WHERE repair_id = ?",
    [id]
    );

    if (!rows.length) {
    return res.status(404).json({
        success: false,
        message: "Repair request not found"
    });
  }

  const [result] = await db.execute(
    `UPDATE repair_request
     SET repair_status = ?
     WHERE repair_id = ?`,
    [repair_status, id]
  );

  if (!result.affectedRows) {
    return res.status(404).json({
      success: false,
      message: "Repair request not found"
    });
  }

  logger.info("Repair status updated", {
    repair_id: id,
    repair_status,
    updated_by: req.user.user_id
  });

  res.json({
    success: true,
    message: "Repair status updated successfully"
  });
};
