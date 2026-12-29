const crypto = require("crypto");

module.exports = (req, res, next) => {
    const apiKey = req.headers["x-iot-api-key"];
    const expectedKey = process.env.IOT_API_KEY;

    if (!expectedKey || typeof apiKey !== "string") {
        return res.status(401).json({ success: false, message: "Invalid API Key"  });
    }

    const provided = Buffer.from(apiKey);
    const expected = Buffer.from(expectedKey);

    if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
        return res.status(401).json({ success: false, message: "Invalid API Key"  });
    }

    next();
};