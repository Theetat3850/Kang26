export function notFound(req, res) {
  res.status(404).json({ message: `ไม่พบเส้นทาง ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  console.error(err);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "ไฟล์มีขนาดใหญ่เกิน 2 MB" });
  }
  if (err.message === "รองรับเฉพาะ JPG, PNG, WEBP") {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "ข้อมูลซ้ำกับข้อมูลที่มีอยู่แล้ว" });
  }

  res.status(500).json({ message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" });
}
