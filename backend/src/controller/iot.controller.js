const db = require("../config/db");

exports.getAllIot = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT * FROM iot ORDER BY id ASC`
        );

        return res.status(200).json({ success: true, total: rows.length, data: rows });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}