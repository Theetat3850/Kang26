const path = require("path");

require("dotenv").config({
    paht: path.resolve(__dirname, "../../.env")
});

const app = require("./app");
const db = require("./config/db");
const logger = require("./utils/logger");

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required");
        }

        await db.query("SELECT 1");

        logger.info("Database Connected");

        app.listen(PORT, () => {
            logger.info(`Server running on PORT ${PORT}`);
        });
    } catch (error) {
        logger.error("Server Startup Fail", error);
        process.exit(1);
    }
};

startServer();