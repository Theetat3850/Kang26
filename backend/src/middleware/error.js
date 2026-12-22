const logger = require("../utils/logger");

const notFound = (req, res, next) => {
    res.status(404).json({ message: "API endpoint not found" });
};

const errorHandler = (err, req, res, next) => {
    logger.error(`${req.method} ${req.originalUrl}`, err);

    const status = err.status || 500;

    res.status(status).json({ message: status >= 500 ? "Internal Server Error" : err.message, ...(process.env.NODE_ENV === "development" && { stack: err.stack }) });
};

module.exports = { notFound, errorHandler};