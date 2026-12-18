
const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');

const ACCESS_TIME = '15m';
const REFRESH_DAYS = 7;
const COOKIE_NAME = 'refreshToken';

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000
};

// ---------- HELPER ----------

const hashToken = token =>
    crypto.createHash('sha256').update(token).digest('hex');

const getCookie = (req, name) => {
    const cookies = (req.headers.cookie || '').split(';');

    for (const item of cookies) {
        const [key, ...value] = item.trim().split('=');
        if (key === name) return decodeURIComponent(value.join('='));
    }
    return null;
};

const createAccessToken = user =>
    jwt.sign(
        { sub: user.user_id, role: user.role, type: 'access' },
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TIME }
    );

const createRefreshToken = (user, familyId) => {
    const token = jwt.sign(
        {
            sub: user.user_id,
            family: familyId,
            type: 'refresh',
            jti: crypto.randomUUID()
        },
        process.env.JWT_SECRET,
        { expiresIn: `${REFRESH_DAYS}d` }
    );

    return token;
};

const saveRefreshToken = async (conn, userId, token, familyId) => {
    const decoded = jwt.decode(token);

    await conn.execute(
        `INSERT INTO jwt_token
        (user_id, token_hash, token_family_id, token_expires_at)
        VALUES (?, ?, ?, FROM_UNIXTIME(?))`,
        [userId, hashToken(token), familyId, decoded.exp]
    );
};

const setRefreshCookie = (res, token) =>
    res.cookie(COOKIE_NAME, token, cookieOptions);

const clearRefreshCookie = res =>
    res.clearCookie(COOKIE_NAME, cookieOptions);

// ---------- REGISTER ----------

router.post('/register', async (req, res) => {
    try {
        const {
            user_id, user_name, user_pass,
            user_tel, user_email
        } = req.body;

        if (!user_id || !user_name || !user_pass ||
            !user_tel || !user_email) {
            return res.status(400).json({
                message: 'กรุณากรอกข้อมูลให้ครบ'
            });
        }

        if (!/^\d{13}$/.test(user_id)) {
            return res.status(400).json({
                message: 'รหัสผู้ใช้ต้องเป็นตัวเลข 13 หลัก'
            });
        }

        if (typeof user_pass !== 'string' || user_pass.length < 8) {
            return res.status(400).json({
                message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'
            });
        }

        if (typeof user_name !== 'string' ||
            user_name.length > 100 ||
            user_tel.length > 10 ||
            user_email.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user_email)) {
            return res.status(400).json({
                message: 'ข้อมูลไม่ถูกต้อง'
            });
        }

        const [exists] = await db.execute(
            'SELECT user_id FROM users WHERE user_id = ? OR user_email = ?',
            [user_id, user_email]
        );

        if (exists.length) {
            return res.status(409).json({
                message: 'รหัสผู้ใช้หรืออีเมลนี้มีอยู่แล้ว'
            });
        }

        const hashedPassword = await bcrypt.hash(user_pass, 12);

        await db.execute(
            `INSERT INTO users
            (user_id, user_name, user_pass, user_tel, user_email, role)
            VALUES (?, ?, ?, ?, ?, 'user')`,
            [user_id, user_name, hashedPassword, user_tel, user_email]
        );

        res.status(201).json({
            message: 'สมัครสมาชิกสำเร็จ'
        });

    } catch (err) {
        console.error('REGISTER ERROR:', err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
    }
});

// ---------- LOGIN ----------


router.post('/login', async (req, res) => {
    try {
        const { user_email, user_pass } = req.body;

        if (!user_email || !user_pass) {
            return res.status(400).json({
                message: 'กรุณากรอกอีเมลและรหัสผ่าน'
            });
        }

        const [rows] = await db.execute(
            `SELECT user_id, user_name, user_pass, role
             FROM users WHERE user_email = ?`,
            [user_email]
        );

        if (!rows.length) {
            return res.status(401).json({
                message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
            });
        }

        const user = rows[0];
        const valid = await bcrypt.compare(user_pass, user.user_pass);

        if (!valid) {
            return res.status(401).json({
                message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
            });
        }

        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            const familyId = crypto.randomUUID();
            const refreshToken = createRefreshToken(user, familyId);

            await saveRefreshToken(
                conn, user.user_id, refreshToken, familyId
            );

            await conn.commit();

            setRefreshCookie(res, refreshToken);

            res.json({
                message: 'เข้าสู่ระบบสำเร็จ',
                accessToken: createAccessToken(user),
                user: {
                    user_id: user.user_id,
                    user_name: user.user_name,
                    role: user.role
                }
            });

        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'เกิดข้อผิดพลาดในระบบ'
        });
    }
});

// ---------- REFRESH ----------

router.post('/refresh', async (req, res) => {
    const token = getCookie(req, COOKIE_NAME);

    if (!token) {
        return res.status(401).json({
            message: 'กรุณาเข้าสู่ระบบใหม่'
        });
    }

    let payload;

    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);

        if (payload.type !== 'refresh') throw new Error('Invalid token type');

    } catch {
        clearRefreshCookie(res);
        return res.status(401).json({
            message: 'Refresh Token ไม่ถูกต้องหรือหมดอายุ'
        });
    }

    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            `SELECT * FROM jwt_token
             WHERE token_hash = ?
             FOR UPDATE`,
            [hashToken(token)]
        );

        if (!rows.length) {
            await conn.rollback();
            clearRefreshCookie(res);
            return res.status(401).json({
                message: 'ไม่พบ Session'
            });
        }

        const oldToken = rows[0];

        // ตรวจจับการนำ Token เก่ากลับมาใช้
        if (oldToken.token_revoked_at ||
            new Date(oldToken.token_expires_at) <= new Date()) {

            if (oldToken.token_revoked_at) {
                await conn.execute(
                    `UPDATE jwt_token
                     SET token_revoked_at = COALESCE(token_revoked_at, NOW())
                     WHERE token_family_id = ?`,
                    [oldToken.token_family_id]
                );
            }

            await conn.commit();
            clearRefreshCookie(res);

            return res.status(401).json({
                message: 'Session ไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่'
            });
        }

        const [users] = await conn.execute(
            `SELECT user_id, user_name, role
             FROM users WHERE user_id = ?`,
            [payload.sub]
        );

        if (!users.length || users[0].user_id !== oldToken.user_id ||
            oldToken.token_family_id !== payload.family) {
            await conn.rollback();
            clearRefreshCookie(res);
            return res.status(401).json({
                message: 'Session ไม่ถูกต้อง'
            });
        }

        const user = users[0];
        const newToken = createRefreshToken(user, oldToken.token_family_id);

        await conn.execute(
            `UPDATE jwt_token
             SET token_revoked_at = NOW()
             WHERE token_id = ?`,
            [oldToken.token_id]
        );

        await saveRefreshToken(
            conn, user.user_id, newToken, oldToken.token_family_id
        );

        await conn.commit();

        setRefreshCookie(res, newToken);

        res.json({
            message: 'ต่ออายุ Token สำเร็จ',
            accessToken: createAccessToken(user)
        });

    } catch (err) {
        await conn.rollback();
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
    } finally {
        conn.release();
    }
});

// ---------- LOGOUT ----------

router.post('/logout', async (req, res) => {
    const token = getCookie(req, COOKIE_NAME);

    try {
        if (token) {
            await db.execute(
                `UPDATE jwt_token
                 SET token_revoked_at = NOW()
                 WHERE token_family_id = (
                     SELECT token_family_id FROM (
                         SELECT token_family_id
                         FROM jwt_token
                         WHERE token_hash = ?
                         LIMIT 1
                     ) AS t
                 )
                 AND token_revoked_at IS NULL`,
                [hashToken(token)]
            );
        }

        clearRefreshCookie(res);

        res.json({ message: 'ออกจากระบบสำเร็จ' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในระบบ' });
    }
});

module.exports = router;
