const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");

const { notFound, errorHandler } = require("./middleware/error");
const logger = require("./utils/logger");

// Add Router
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const equipmentRoutes = require("./routes/equipment.routes");
const repairRoutes = require("./routes/repair.routes");
const iotRoutes = require("./routes/iot.routes");

const auth = require("./middleware/auth");


const app = express();

app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false
}));

app.use((req, res, next) => {
    logger.debug(`${req.method} ${req.originalUrl}`);
    next();
});


// Health Check
app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "IT Repair API is Running." });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/repair", repairRoutes);
app.use("/api/iot", iotRoutes);

// Error Handler
app.use(notFound);
app.use(errorHandler);

// Export Modules
module.exports = app;