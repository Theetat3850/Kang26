# Take Leave — Main Project (Backend First)

โปรเจกต์ระบบลางานที่เตรียมโครงสร้าง Main Folder ไว้แล้ว โดยตอนนี้มีเฉพาะ Backend และ Database เท่านั้น **ยังไม่มี Frontend** เมื่อทีม Frontend ส่งงานมา ให้นำโฟลเดอร์ `frontend/` มาเพิ่มที่ root แล้วค่อยเพิ่ม service ใน Compose ภายหลังได้

## 1. โครงสร้างโปรเจกต์

```text
take-leave/
├── backend/
│   ├── src/
│   │   ├── config/             # MariaDB connection pool
│   │   ├── middleware/         # Authentication / error handling
│   │   ├── routes/             # Auth / Users / Leaves / Uploads
│   │   ├── scripts/            # Password migration script
│   │   ├── utils/              # Department-role policy
│   │   └── server.js
│   ├── test/
│   ├── uploads/
│   ├── Dockerfile              # Production image
│   ├── Dockerfile.dev          # Development image with nodemon
│   └── package.json
├── database/
│   ├── init/                   # SQL executed on first DB initialization
│   └── migrations/             # SQL for an existing database
├── .env                        # Create locally; do not commit
├── .env.example
├── .env.host.example
├── docker-compose.yml          # Development: MariaDB + Backend
└── compose.deploy.yml          # Deployment: MariaDB + Backend image
```

## 2. Requirements

- Docker Desktop + Docker Compose plugin
- Node.js 22+ (เฉพาะกรณีต้องการรัน Backend บน Windows โดยตรง)
- Postman สำหรับทดสอบ API

## 3. เริ่มต้นบน Windows ด้วย Docker Compose

เปิด Terminal ที่ root ของโปรเจกต์ `take-leave/`:

```powershell
Copy-Item .env.example .env
```

แก้ `.env` อย่างน้อย 3 ค่า:

- `DB_ROOT_PASSWORD`
- `DB_PASSWORD`
- `JWT_SECRET` (สุ่มและยาวอย่างน้อย 32 ตัวอักษร)

เริ่ม MariaDB และ Backend:

```powershell
docker compose up -d --build
```

ตรวจสอบสถานะ:

```powershell
docker compose ps
docker compose logs -f backend
```

Health check:

```text
http://localhost:3000/api/health
```

ผลลัพธ์เมื่อ Backend และ DB พร้อม:

```json
{
  "status": "ok",
  "database": "connected"
}
```

### สำคัญ: รหัสผ่านบัญชีเริ่มต้น

SQL เริ่มต้นมีบัญชีเดิมจากไฟล์ฐานข้อมูล:

- `user_id`: `1429900641749`
- รหัสผ่านเริ่มต้นก่อน hash: `12345678`
- role: `admin`
- department: `it`

ระบบใช้ bcrypt ดังนั้นหลังสร้างฐานข้อมูลครั้งแรก ให้ hash รหัสผ่านก่อน Login:

```powershell
docker compose exec backend npm run migrate:passwords
```

จากนั้นทดสอบ Login ด้วย Postman ได้เลย อย่าใช้บัญชีตัวอย่างนี้บน Production โดยไม่เปลี่ยนรหัสผ่านก่อน

> SQL ใน `database/init/` จะถูกรันเฉพาะตอนสร้าง volume ฐานข้อมูลใหม่ครั้งแรกเท่านั้น การแก้ไฟล์ SQL ภายหลังจะไม่เปลี่ยนฐานข้อมูลที่มีอยู่แล้ว

## 4. รัน Backend บน Windows โดยตรง (ทางเลือก)

หากต้องการให้ Docker รันเฉพาะ MariaDB และรัน Node.js บน Windows:

```powershell
docker compose up -d db
Copy-Item .env.host.example backend/.env
```

แก้ `backend/.env` ให้ตรงกับรหัสผ่านใน root `.env` แล้วติดตั้งและรัน:

```powershell
cd backend
npm install
npm run dev
```

ใน `backend/.env` ต้องใช้:

```env
DB_HOST=127.0.0.1
DB_PORT=3307
```

เพราะ Node.js รันบน Windows host ส่วน MariaDB เปิดพอร์ต host `3307` ไว้ให้เชื่อมต่อ

## 5. ใช้ฐานข้อมูลเดิมที่มีอยู่แล้ว

ถ้ามีฐานข้อมูล `take_leave` ที่สร้างจาก SQL เก่าอยู่แล้ว:

1. สำรองฐานข้อมูลก่อน
2. อย่าใช้ `database/init/001_take_leave.sql` ทับฐานข้อมูลเดิม
3. รัน `database/migrations/001_existing_database.sql` กับฐานข้อมูลเดิมหนึ่งครั้ง
4. รัน `npm run migrate:passwords` เพื่อแปลงรหัสผ่าน plain text เป็น bcrypt

Migration เพิ่ม `end_date`, `reason`, `approval_status`, `approved_by`, `created_at` ให้ตาราง `data` และขยาย `users.user_pass` เป็น 255 ตัวอักษร

## 6. API ที่มีในตอนนี้

Base URL: `http://localhost:3000`

| Method | Endpoint | สิทธิ์ | รายละเอียด |
|---|---|---|---|
| GET | `/api/health` | Public | ตรวจ Backend และ DB |
| POST | `/api/auth/login` | Public | เข้าสู่ระบบ |
| POST | `/api/auth/logout` | Public | ออกจากระบบ / revoke session |
| GET | `/api/auth/me` | Login | ข้อมูลผู้ใช้ปัจจุบัน |
| POST | `/api/users` | Admin | สร้างบัญชีผู้ใช้ |
| GET | `/api/users` | Admin | ดูรายชื่อผู้ใช้ |
| POST | `/api/leaves` | Login | ส่งคำขอลา |
| GET | `/api/leaves` | Login | ดูคำขอลา |
| PATCH | `/api/leaves/:id/decision` | Manager/Admin | อนุมัติหรือปฏิเสธคำขอในแผนกเดียวกัน |
| POST | `/api/uploads/profile-picture` | Login | อัปโหลดรูปโปรไฟล์ (`multipart/form-data`, field `image`) |

### Login

`POST /api/auth/login`

```json
{
  "user_id": "1429900641749",
  "password": "12345678"
}
```

ไม่จำเป็นต้องส่ง role หรือ department จาก Frontend เพราะ Backend อ่านค่าจริงจากฐานข้อมูลและใช้ค่านั้นกำหนดสิทธิ์

### Create Leave

`POST /api/leaves`

```json
{
  "start_date": "2026-12-15",
  "end_date": "2026-12-16",
  "leave_type": "ลากิจ",
  "reason": "มีธุระส่วนตัว"
}
```

ประเภทการลาที่รองรับ: `ลากิจ`, `ลาป่วย`, `ลาคลอด`, `ลาพักร้อน`

### Approve / Reject Leave

`PATCH /api/leaves/:id/decision`

```json
{
  "decision": "approved"
}
```

ค่า `decision` ใช้ `approved` หรือ `rejected`

## 7. Department / Role Policy

ตัวอย่างนโยบายปัจจุบันอยู่ที่ `backend/src/utils/departmentRole.js`:

- `it`: `admin`, `manager`, `user`
- `engineer`: `engineer`, `manager`, `user`

แก้ให้ตรงกับกฎขององค์กรก่อนใช้งานจริง

## 8. Build และ Push Backend Image ไป Private Registry

ตัวอย่างใช้ Registry ใน LAN:

```powershell
docker build -t 192.168.200.200:5000/take-leave-backend:1.0.0 ./backend
docker push 192.168.200.200:5000/take-leave-backend:1.0.0
```

ถ้า Registry ใช้ HTTP ต้องตั้ง Docker Engine ของเครื่องที่ Build/Push ให้ trust registry `192.168.200.200:5000` เป็น insecure registry ก่อน แล้ว Restart Docker Engine

## 9. Deploy บน Ubuntu Test / Production

คัดลอก Main Folder ไปยังเครื่องปลายทาง หรือดึงจาก GitLab แล้วสร้าง `.env` จาก `.env.example` บนเครื่องนั้น ตั้งค่า DB password และ JWT secret ให้เป็นค่าของแต่ละ environment จากนั้นตั้งค่า image tag เช่น:

```env
REGISTRY=192.168.200.200:5000
BACKEND_IMAGE=take-leave-backend
BACKEND_TAG=1.0.0
```

สั่ง Deploy:

```bash
docker compose -f compose.deploy.yml pull
docker compose -f compose.deploy.yml up -d
docker compose -f compose.deploy.yml ps
```

ตรวจสอบ:

```bash
curl http://127.0.0.1:3000/api/health
docker compose -f compose.deploy.yml logs -f backend
```

หากเป็นฐานข้อมูลใหม่ ให้ hash รหัสผ่านบัญชีเริ่มต้นหลัง Container พร้อม:

```bash
docker compose -f compose.deploy.yml exec backend npm run migrate:passwords
```

`compose.deploy.yml` ไม่เปิด MariaDB ออกสู่ Host network และเก็บข้อมูล DB / uploads ใน Docker volumes

## 10. เตรียมรวม Frontend ภายหลัง

เมื่อได้รับ Frontend ให้เพิ่มโฟลเดอร์ `frontend/` ที่ root เท่านั้น จากนั้นตรวจ Dockerfile และ port ของ Frontend แล้วค่อยเพิ่ม service ใน `docker-compose.yml` และ `compose.deploy.yml` โดยไม่ต้องย้ายหรือเปลี่ยนโครงสร้าง Backend

กำหนด `CLIENT_ORIGIN` เป็น origin ของ Frontend เช่น `http://localhost:5173` หรือ URL จริง และฝั่ง Frontend ต้องส่ง request แบบ credentials เมื่อใช้ HttpOnly Cookie

## 11. ข้อควรทราบก่อน Production

- เปลี่ยนรหัสผ่านบัญชีเริ่มต้น และใช้ secret ที่สุ่มใหม่ทุก environment
- ใช้ HTTPS ใน Production; เมื่อ Frontend อยู่คนละ site ให้ตั้ง `COOKIE_SAME_SITE=none` และ `secure` จะเปิดอัตโนมัติเมื่อ `NODE_ENV=production`
- ใช้ CSRF protection เพิ่มเติมเมื่อเปิดใช้ cookie authentication ข้าม site
- ตาราง `jwt_token` ถูกใช้เก็บ hash ของ session token และ Logout จะ revoke session
- ฟังก์ชันคำนวณวันลาคงเหลือ, วันหยุด, ยกเลิกคำขอ และรายงาน ยังไม่ได้ทำในรุ่นเริ่มต้น
- `iot` table ถูกเก็บไว้ตาม SQL ต้นฉบับ แต่ยังไม่มี IoT API ในโปรเจกต์นี้
