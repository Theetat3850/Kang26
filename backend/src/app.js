const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const authRouter = require("./routes/auth.routes");

const app = express();

app.use(helmet());

const origins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map(x => x.trim())
    : [];

app.use(cors({
    origin: origins.length ? origins: false
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100
}));

app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "IT Repair API is Running." });
});

app.use("/api/auth", authRouter);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API not found"
  });
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 500).json({ success: false, message: err.status ? err.message: "Internal Server Error" });
});

module.exports = app;