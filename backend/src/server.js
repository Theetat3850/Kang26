const path = require("path");

require("dotenv").config({
    paht: path.resolve(__dirname, "../../.env")
});

const app = require("./app");
const db = require("./config/db");

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await db.query("SELECT 1");

        console.log("Database Connected!!!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed: ", error.message);
        process.exit(1);
    }
}

startServer();