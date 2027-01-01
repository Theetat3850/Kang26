const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");

const { notFound, errorHandler } = require("./middleware/error");
const logger = require("./utils/logger");

// IMPORT ROUTER FILE
const iotRouter = require("./routes/iot.routes");
const authRouter = require("./routes/auth.routes");
const userRouter = require("./routes/user.routes");

const app = express();

app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false
}));

// DEBUG
app.use((req, res, next) => {
    logger.debug(`${req.method} ${req.originalUrl}`);
    next();
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "API is running" });
});

// API ROUTES
app.use("/api/iot", iotRouter);
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);

// ERROR HANDLER
app.use(notFound);
app.use(errorHandler);

// EXPORT MODULES
module.exports = app;