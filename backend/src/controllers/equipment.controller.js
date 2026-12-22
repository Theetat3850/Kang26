const db = require("../config/db");

// GET ALL EQUIPMENT
exports.list = async (req, res) => {
    const [rows] = await db.execute(
        `SELECT equipment_id, equipment_name FROM equipment ORDER BY equipment_id ASC`
    );

    res.json({ success: true, count: rows.length, data: rows });
};

// GET EQUIPMENT BY ID
exports.getById = async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ message: "Invalid equipment ID" });
    }
    
    const [rows] = await db.execute(
        `SELECT equipment_id, equipment_name FROM equipment WHERE equipment_id = ? LIMIT 1`,
        [id]
    );

    if (!rows.length) {
        return res.status(400).json({ message: "Equipment not found" });
    }

    res.json({ success: true, data: rows });
};