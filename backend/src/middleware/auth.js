const jwt = require("jsonwebtoken");

function authenticate(req, res, next) {
    const header = req.header.authorization || '';
    const [scheme, token] = header.split(' ');

    if ( scheme !== 'Bearer' || !token ) {
        return res.status(401).json({ message: "กรุณาเข้าสู่ระบบ" });
    }
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        return res.status(500).json({ message: "Token ไม่ถูกต้องหรือหมดอายุ" });
    }
}

function allowRoles(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Permission Denied" });
        }
        next();
    };
}

module.exports = { authenticate, allowRoles };