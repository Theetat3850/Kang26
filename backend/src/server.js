
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- MIDDLEWARE ----------

app.use(helmet());

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ---------- RATE LIMIT ----------

const apiLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        message: 'มีการเรียก API มากเกินไป กรุณาลองใหม่ภายหลัง'
    }
});

app.use('/api', apiLimit);

// ---------- ROUTES ----------

app.use('/api/authroutes', require('./routes/auth.routes'));

// เพิ่ม routes อื่นภายหลัง
// app.use('/api/users', require('./routes/users'));
// app.use('/api/tickets', require('./routes/tickets'));
// app.use('/api/dashboard', require('./routes/dashboard'));
// app.use('/api/iot', require('./routes/iot'));

// ---------- HEALTH CHECK ----------

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'IT Service API is running'
    });
});

// ---------- 404 ----------

app.use((req, res) => {
    res.status(404).json({
        message: 'ไม่พบ API ที่เรียกใช้งาน'
    });
});

// ---------- ERROR HANDLER ----------

app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: 'เกิดข้อผิดพลาดในระบบ'
    });
});

// ---------- START SERVER ----------

app.listen(PORT, '0.0.0.0', () => {
    console.log(`IT Service API running on port ${PORT}`);
});
