// Require Lib
require("dotenv").config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./config/db');

// Setting
const app = express();
app.set('trust proxy', 1);
app.disable('x-powerd-by');
app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map(x => x.trim()) : false,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '1mb' }));

// API IN FILE
app.use('/api/auth', rateLimit({ windowsMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/api/health', async (req, res, next) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', database: 'connected' });
    } catch (e) {
        next(e);
    }
});

// IMPORT API FILE
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/catagories', require('./routes/catagories'));
app.use('/api/tickets', require('./routes/tickets'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/iot', require('./routes/iot'));

// ERROR RES
app.use((req, res) => res.status(404).json({ message: "ไม่พบ API endpoint นี้" }));
app.use((err, req, res, next) => {
    console.error(err);

    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: "ข้อมูลซ้ำ" });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(409).json({ message: "ข้อมูลอ้างอิงไม่ถูกต้อง" });
    }

    res.status(500).json({ message: 'Internal Server Error' });
});

// DB CONNECT
const port = Number(process.env.PORT || 3000);
(async () => {
    try {
        await db.query('SELECT 1');
        app.listen(PORT, () => console.log(`IT Repair API listening on PORT: ${port}`));
    } catch (err) {
        console.error('Fail to connect to DB', err.message);
        process.exit(1);
    }
})();