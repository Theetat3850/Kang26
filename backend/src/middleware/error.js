const logger = require("../utils/logger");

const notFound = (req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    error.status = 404;
    next(error);
};

const errorHandler = (err, req, res, next) => {
    logger.error(`${req.method} ${req.originalUrl}`, err);

    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || err.statusCode || 500;

    return res.status(status).json({ success: false, message: status >= 500 ? "Internal Server Error" : err.message,...err(process.env.NODE_ENV === "development" && { stack: err.stack }) });
};

module.exports = { notFound, errorHandler };