const isDev = process.env.NODE_ENV !== "production";

const logger = {
    info: (message, data) =>
        console.log(`[INFO] ${message}`, data || ""),
    warn: (message, data) =>
        console.log(`[WARN] ${message}`, data || ""),
    error: (message, error) =>
        console.log(`[ERROR] ${message}`, error?.stack || error || ""),
    debug: (message, data) => {
        if (isDev) {
            console.log(`[DEBUG] ${message}`, data || "");
        }
    }
};

module.exports = logger;